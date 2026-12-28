-- =====================================================================
--  ARCHIRIDION — Schema do Supabase
--  Como usar: Supabase → SQL Editor → New query → cole tudo → Run.
--  O script é idempotente (pode rodar de novo sem quebrar).
--
--  Princípio: o navegador NUNCA altera moedas, inventário, dados ou
--  segredos diretamente. Tudo que é sensível passa por funções RPC
--  "security definer" que validam as regras no servidor.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- PERFIS (1 por usuário do Auth)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  username        text not null check (char_length(username) between 3 and 24),
  personagem_slug text,                     -- contrato vinculado (ex.: 'edgar-vane')
  papel           text not null default 'jogador' check (papel in ('jogador', 'mestre', 'admin')),
  moedas          integer not null default 100 check (moedas >= 0),
  criado_em       timestamptz not null default now()
);
create unique index if not exists profiles_username_lower on public.profiles (lower(username));
create unique index if not exists profiles_personagem_unico on public.profiles (personagem_slug) where personagem_slug is not null;

alter table public.profiles enable row level security;

create or replace function public.eh_mestre()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and papel in ('mestre', 'admin'));
$$;

drop policy if exists "perfil: ler o próprio ou mestre" on public.profiles;
create policy "perfil: ler o próprio ou mestre" on public.profiles
  for select to authenticated using (id = auth.uid() or public.eh_mestre());

drop policy if exists "perfil: editar o próprio" on public.profiles;
create policy "perfil: editar o próprio" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- O jogador só pode alterar o próprio username. Moedas/papel/contrato: só via RPC ou painel.
revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (username) on public.profiles to authenticated;

-- Cria o perfil automaticamente quando alguém se cadastra
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_username text := nullif(trim(new.raw_user_meta_data ->> 'username'), '');
begin
  if v_username is null
     or v_username !~ '^[A-Za-z0-9_.-]{3,24}$'
     or exists (select 1 from public.profiles where lower(username) = lower(v_username)) then
    v_username := 'jogador_' || substr(replace(new.id::text, '-', ''), 1, 8);
  end if;
  insert into public.profiles (id, username) values (new.id, v_username);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- MERCADO NEGRO
-- ---------------------------------------------------------------------
create table if not exists public.itens_loja (
  id         text primary key,
  nome       text not null,
  descricao  text not null default '',
  categoria  text not null default 'diversos'
             check (categoria in ('armas', 'reliquias', 'proibidos', 'consumiveis', 'documentos', 'diversos')),
  raridade   text not null default 'comum'
             check (raridade in ('comum', 'incomum', 'raro', 'epico', 'lendario', 'amaldicoado')),
  preco      integer not null check (preco >= 0),
  estoque    integer check (estoque is null or estoque >= 0),   -- null = ilimitado
  ativo      boolean not null default true,
  ordem      integer not null default 0
);
alter table public.itens_loja enable row level security;

drop policy if exists "loja: catálogo público" on public.itens_loja;
create policy "loja: catálogo público" on public.itens_loja
  for select to anon, authenticated using (ativo or public.eh_mestre());

drop policy if exists "loja: mestre gerencia" on public.itens_loja;
create policy "loja: mestre gerencia" on public.itens_loja
  for all to authenticated using (public.eh_mestre()) with check (public.eh_mestre());

create table if not exists public.inventario (
  user_id       uuid not null references public.profiles (id) on delete cascade,
  item_id       text not null references public.itens_loja (id),
  quantidade    integer not null default 1 check (quantidade > 0),
  atualizado_em timestamptz not null default now(),
  primary key (user_id, item_id)
);
alter table public.inventario enable row level security;
revoke insert, update, delete on public.inventario from anon, authenticated;

drop policy if exists "inventário: ler o próprio ou mestre" on public.inventario;
create policy "inventário: ler o próprio ou mestre" on public.inventario
  for select to authenticated using (user_id = auth.uid() or public.eh_mestre());

create table if not exists public.transacoes (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  valor       integer not null,            -- negativo = gasto, positivo = ganho
  saldo_apos  integer not null,
  motivo      text not null,
  item_id     text references public.itens_loja (id),
  criado_por  uuid,
  criado_em   timestamptz not null default now()
);
alter table public.transacoes enable row level security;
revoke insert, update, delete on public.transacoes from anon, authenticated;

drop policy if exists "transações: ler as próprias ou mestre" on public.transacoes;
create policy "transações: ler as próprias ou mestre" on public.transacoes
  for select to authenticated using (user_id = auth.uid() or public.eh_mestre());

-- Compra atômica: confere saldo e estoque, debita, entrega o item e registra.
create or replace function public.comprar_item(p_item_id text, p_quantidade integer default 1)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  v_item  public.itens_loja;
  v_total integer;
  v_saldo integer;
begin
  if v_uid is null then raise exception 'Faça login para negociar.'; end if;
  if p_quantidade is null or p_quantidade < 1 or p_quantidade > 99 then raise exception 'Quantidade inválida.'; end if;

  select * into v_item from public.itens_loja where id = p_item_id and ativo for update;
  if not found then raise exception 'Item indisponível.'; end if;
  if v_item.estoque is not null and v_item.estoque < p_quantidade then raise exception 'Estoque insuficiente.'; end if;

  v_total := v_item.preco * p_quantidade;

  update public.profiles set moedas = moedas - v_total
   where id = v_uid and moedas >= v_total
   returning moedas into v_saldo;
  if not found then raise exception 'Moedas insuficientes.'; end if;

  if v_item.estoque is not null then
    update public.itens_loja set estoque = estoque - p_quantidade where id = p_item_id;
  end if;

  insert into public.inventario (user_id, item_id, quantidade) values (v_uid, p_item_id, p_quantidade)
  on conflict (user_id, item_id)
  do update set quantidade = public.inventario.quantidade + excluded.quantidade, atualizado_em = now();

  insert into public.transacoes (user_id, valor, saldo_apos, motivo, item_id, criado_por)
  values (v_uid, -v_total, v_saldo, 'compra', p_item_id, v_uid);

  return v_saldo;
end $$;

-- Mestre dá/remove moedas de um jogador.
create or replace function public.conceder_moedas(p_user uuid, p_valor integer, p_motivo text default 'ajuste do mestre')
returns integer language plpgsql security definer set search_path = public as $$
declare v_saldo integer;
begin
  if not public.eh_mestre() then raise exception 'Apenas o Mestre pode fazer isso.'; end if;
  update public.profiles set moedas = moedas + p_valor
   where id = p_user and moedas + p_valor >= 0
   returning moedas into v_saldo;
  if not found then raise exception 'Jogador não encontrado ou saldo ficaria negativo.'; end if;
  insert into public.transacoes (user_id, valor, saldo_apos, motivo, criado_por)
  values (p_user, p_valor, v_saldo, coalesce(p_motivo, 'ajuste do mestre'), auth.uid());
  return v_saldo;
end $$;

-- ---------------------------------------------------------------------
-- MESA: rolagens de dados (feitas no servidor = sem trapaça)
-- ---------------------------------------------------------------------
create table if not exists public.rolagens (
  id              bigint generated always as identity primary key,
  mesa            text not null default 'principal',
  user_id         uuid not null references public.profiles (id) on delete cascade,
  autor           text not null,
  personagem_slug text,
  rotulo          text,
  quantidade      integer not null,
  lados           integer not null,
  modificador     integer not null default 0,
  resultados      integer[] not null,
  total           integer not null,
  criado_em       timestamptz not null default now()
);
create index if not exists rolagens_mesa_data on public.rolagens (mesa, criado_em desc);
alter table public.rolagens enable row level security;
revoke insert, update, delete on public.rolagens from anon, authenticated;

drop policy if exists "rolagens: logados leem" on public.rolagens;
create policy "rolagens: logados leem" on public.rolagens
  for select to authenticated using (true);

create or replace function public.rolar_dados(
  p_mesa text, p_quantidade integer, p_lados integer,
  p_modificador integer default 0, p_personagem text default null, p_rotulo text default null
) returns public.rolagens language plpgsql security definer set search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  v_autor text;
  v_res   integer[];
  v_row   public.rolagens;
begin
  if v_uid is null then raise exception 'Faça login para rolar na mesa.'; end if;
  if p_quantidade not between 1 and 20 then raise exception 'Quantidade de dados inválida.'; end if;
  if p_lados not in (2, 4, 6, 8, 10, 12, 20, 100) then raise exception 'Dado inválido.'; end if;
  if abs(coalesce(p_modificador, 0)) > 99 then raise exception 'Modificador inválido.'; end if;

  select username into v_autor from public.profiles where id = v_uid;
  select array_agg(1 + floor(random() * p_lados)::int) into v_res from generate_series(1, p_quantidade);

  insert into public.rolagens (mesa, user_id, autor, personagem_slug, rotulo, quantidade, lados, modificador, resultados, total)
  values (
    left(coalesce(p_mesa, 'principal'), 40), v_uid, coalesce(v_autor, 'Jogador'),
    left(p_personagem, 60), left(p_rotulo, 40),
    p_quantidade, p_lados, coalesce(p_modificador, 0), v_res,
    (select sum(x) from unnest(v_res) x) + coalesce(p_modificador, 0)
  )
  returning * into v_row;
  return v_row;
end $$;

-- Tempo real para a mesa
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'rolagens'
  ) then
    alter publication supabase_realtime add table public.rolagens;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- FAÇA PARTE: inscrições (qualquer um envia, só o Mestre lê)
-- ---------------------------------------------------------------------
create table if not exists public.inscricoes (
  id              bigint generated always as identity primary key,
  nome            text not null check (char_length(nome) between 2 and 80),
  idade           integer check (idade between 10 and 120),
  discord         text not null check (char_length(discord) between 2 and 64),
  email           text check (email is null or (char_length(email) <= 120 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  experiencia     text check (char_length(experiencia) <= 40),
  como_conheceu   text check (char_length(como_conheceu) <= 80),
  disponibilidade text check (char_length(disponibilidade) <= 300),
  conceito        text check (char_length(conceito) <= 3200),
  motivacao       text check (char_length(motivacao) <= 3000),
  status          text not null default 'nova' check (status in ('nova', 'em_analise', 'aprovada', 'recusada')),
  user_id         uuid default auth.uid() references auth.users (id) on delete set null,
  criado_em       timestamptz not null default now()
);
alter table public.inscricoes enable row level security;

drop policy if exists "inscrições: qualquer um envia" on public.inscricoes;
create policy "inscrições: qualquer um envia" on public.inscricoes
  for insert to anon, authenticated
  with check (status = 'nova' and (user_id is null or user_id = auth.uid()));

drop policy if exists "inscrições: mestre gerencia" on public.inscricoes;
create policy "inscrições: mestre gerencia" on public.inscricoes
  for all to authenticated using (public.eh_mestre()) with check (public.eh_mestre());

grant insert on public.inscricoes to anon, authenticated;

-- ---------------------------------------------------------------------
-- O COFRE DE EDGAR (senha guardada só no servidor)
-- ---------------------------------------------------------------------
-- Qualquer visitante pode tentar. Senha certa → por enquanto NÃO abre: responde `mensagem`.
-- A senha é definida com definir_senha_cofre() (só a chave secreta). Nenhuma senha fica neste arquivo.
create table if not exists public.cofre_config (
  id         boolean primary key default true check (id),   -- linha única
  senha_hash text not null,
  conteudo   text not null default '',                     -- o que aparece se um dia o cofre abrir
  recompensa integer not null default 0 check (recompensa >= 0),
  abre       boolean not null default false,               -- false = senha certa, mas o cofre não abre
  mensagem   text not null default 'Você não é Edgar Vane'
);
alter table public.cofre_config enable row level security;   -- sem policies = inacessível ao cliente
revoke all on public.cofre_config from anon, authenticated;

create table if not exists public.cofre_tentativas (
  id        bigint generated always as identity primary key,
  user_id   uuid references public.profiles (id) on delete cascade,   -- null = visitante
  origem    text,                                                      -- conta ou IP
  acertou   boolean not null default false,
  criado_em timestamptz not null default now()
);
create index if not exists cofre_tentativas_user on public.cofre_tentativas (user_id, criado_em desc);
create index if not exists cofre_tentativas_origem on public.cofre_tentativas (origem, criado_em desc);
alter table public.cofre_tentativas enable row level security;
revoke all on public.cofre_tentativas from anon, authenticated;

create or replace function public._origem_pedido()
returns text language sql stable set search_path = public as $$
  select coalesce(
    auth.uid()::text,
    'ip:' || coalesce(
      nullif(trim(split_part(nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ',', 1)), ''),
      nullif(current_setting('request.headers', true), '')::json ->> 'cf-connecting-ip',
      'desconhecido'
    )
  );
$$;

create or replace function public.abrir_cofre(p_senha text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare
  v_uid      uuid := auth.uid();
  v_origem   text := public._origem_pedido();
  v_cfg      public.cofre_config;
  v_recentes integer;
begin
  if p_senha is null or p_senha !~ '^[0-9]{1,12}$' then
    return json_build_object('ok', false);
  end if;

  select count(*) into v_recentes from public.cofre_tentativas
   where origem = v_origem and not acertou and criado_em > now() - interval '10 minutes';
  if v_recentes >= 10 then
    raise exception 'O cofre travou. Tente novamente em alguns minutos.';
  end if;

  select * into v_cfg from public.cofre_config where id;
  if not found then raise exception 'O cofre ainda não foi configurado.'; end if;

  if extensions.crypt(p_senha, v_cfg.senha_hash) <> v_cfg.senha_hash then
    insert into public.cofre_tentativas (user_id, origem, acertou) values (v_uid, v_origem, false);
    return json_build_object('ok', false);
  end if;

  insert into public.cofre_tentativas (user_id, origem, acertou) values (v_uid, v_origem, true);

  if not v_cfg.abre then
    return json_build_object('ok', true, 'aberto', false, 'mensagem', v_cfg.mensagem);
  end if;
  return json_build_object('ok', true, 'aberto', true, 'mensagem', v_cfg.mensagem, 'conteudo', v_cfg.conteudo);
end $$;

create or replace function public.definir_senha_cofre(p_senha text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  if p_senha is null or p_senha !~ '^[0-9]{4}$' then
    raise exception 'A senha do cofre precisa ter 4 dígitos.';
  end if;
  update public.cofre_config set senha_hash = extensions.crypt(p_senha, extensions.gen_salt('bf')) where id;
  if not found then
    insert into public.cofre_config (senha_hash, conteudo) values (extensions.crypt(p_senha, extensions.gen_salt('bf')), '');
  end if;
end $$;

-- Linha inicial com uma senha aleatória (impossível de adivinhar) até rodar definir_senha_cofre()
insert into public.cofre_config (senha_hash)
values (extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf')))
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- PERMISSÕES DAS FUNÇÕES
-- ---------------------------------------------------------------------
revoke execute on function public.comprar_item(text, integer) from public, anon;
revoke execute on function public.conceder_moedas(uuid, integer, text) from public, anon;
revoke execute on function public.rolar_dados(text, integer, integer, integer, text, text) from public, anon;
revoke execute on function public.abrir_cofre(text) from public;
revoke execute on function public._origem_pedido() from public, anon, authenticated;
revoke execute on function public.definir_senha_cofre(text) from public, anon, authenticated;
grant execute on function public.comprar_item(text, integer) to authenticated;
grant execute on function public.conceder_moedas(uuid, integer, text) to authenticated;
grant execute on function public.rolar_dados(text, integer, integer, integer, text, text) to authenticated;
grant execute on function public.abrir_cofre(text) to anon, authenticated;          -- visitantes podem tentar
grant execute on function public.definir_senha_cofre(text) to service_role;          -- só a chave secreta

-- ---------------------------------------------------------------------
-- CATÁLOGO INICIAL (mesmos IDs de data/mercado.json — itens de exemplo)
-- ---------------------------------------------------------------------
insert into public.itens_loja (id, nome, categoria, raridade, preco, estoque, ordem, descricao) values
  ('revolver-enferrujado', 'Revólver Enferrujado',       'armas',       'comum',       120, null, 1, 'Seis câmaras, cinco funcionam. Não pergunte qual.'),
  ('lamina-tungstenio',    'Lâmina de Tungstênio',       'armas',       'incomum',     250, null, 2, 'Forjada com sobras do Muro. Pesada, fria e quase indestrutível.'),
  ('kit-medico',           'Kit Médico Clandestino',     'consumiveis', 'comum',        60, null, 3, 'Agulha, linha e algo que parece antisséptico.'),
  ('ficha-hessara',        'Ficha de Cassino de Hessara','diversos',    'incomum',      90, null, 4, 'Os cassinos caíram, mas algumas mesas ainda aceitam estas fichas.'),
  ('frasco-sylveris',      'Frasco de Água de Sylveris', 'proibidos',   'raro',        350, null, 5, 'Líquido corrosivo coletado dos rios de Sinnovale. O frasco já está ficando fino.'),
  ('mapa-rotas-geladas',   'Mapa das Rotas Geladas',     'documentos',  'raro',        400, null, 6, 'Uma cópia — supostamente fiel — das rotas comerciais secretas de Kryphos.'),
  ('fragmento-abismo',     'Fragmento do Abismo',        'reliquias',   'amaldicoado', 900, 1,    7, 'Pedra escura trazida de Zathra. Quem a segura por muito tempo começa a ouvir coisas.'),
  ('passe-wolfram',        'Passe de Acesso — Wolfram',  'proibidos',   'epico',      1200, 3,    8, 'Um contato interno autorizado. Abre o portão do Distrito 8 — uma vez.')
on conflict (id) do nothing;
