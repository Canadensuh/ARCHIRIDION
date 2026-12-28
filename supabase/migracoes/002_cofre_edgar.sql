-- =====================================================================
--  002 — O COFRE DE EDGAR (versão 2)
--  Como usar: Supabase → SQL Editor → New query → cole tudo → Run.
--
--  • Qualquer visitante pode tentar a senha (sem precisar de conta).
--  • A senha e a resposta ficam SÓ no servidor (o site nunca as recebe).
--  • Senha certa → o cofre NÃO abre: responde com a `mensagem`
--    ("Você não é Edgar Vane"). Para um dia abrir: cofre_config.abre = true.
--  • Limite: 10 erros a cada 10 minutos por visitante (IP) ou conta.
--  • A senha é definida pela função definir_senha_cofre() — só a chave
--    secreta (service_role) consegue chamá-la. Nenhuma senha fica neste arquivo.
-- =====================================================================

-- tentativas agora podem ser de visitantes (sem conta)
alter table public.cofre_tentativas alter column user_id drop not null;
alter table public.cofre_tentativas add column if not exists origem text;
create index if not exists cofre_tentativas_origem on public.cofre_tentativas (origem, criado_em desc);

-- o que acontece quando a senha está certa
alter table public.cofre_config add column if not exists abre boolean not null default false;
alter table public.cofre_config add column if not exists mensagem text not null default 'Você não é Edgar Vane';

update public.cofre_config
   set abre = false,
       mensagem = 'Você não é Edgar Vane',
       recompensa = 0
 where id;

-- quem está tentando: a conta (se logado) ou o IP do visitante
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

-- troca a senha (só a chave secreta / painel do Supabase)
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

-- permissões
revoke execute on function public._origem_pedido() from public, anon, authenticated;
revoke execute on function public.abrir_cofre(text) from public;
grant execute on function public.abrir_cofre(text) to anon, authenticated;
revoke execute on function public.definir_senha_cofre(text) from public, anon, authenticated;
grant execute on function public.definir_senha_cofre(text) to service_role;
