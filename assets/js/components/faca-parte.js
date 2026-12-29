/**
 * FAÇA PARTE — formulário de inscrição (8 etapas) que surge no CENTRO da tela, por cima do Lobby. Rota: #/faca-parte
 * Para mudar perguntas, edite ETAPAS. As respostas ficam na tela se a pessoa fechar e voltar (até recarregar a página).
 * Envio: CONFIG.inscricao.url (a planilha do formulário antigo). Visual: css/screens/lobby-areas.css
 */
import { ASSET, assetNovo } from '../core/assets.js';
import { esc } from '../core/dom.js';
import { sfx } from '../core/audio.js';
import { CONFIG } from '../config.js';

/* campos: [name, tipo, pergunta, opções] · obrigatório, a não ser com livre: true · meia: true = dois por linha */
const ETAPAS = [
  { nome: 'Jogador', titulo: 'Informações do jogador', campos: [
    ['playerName', 'text', 'Nome pelo qual deseja ser chamado', { dica: 'Nome que ficará nos créditos' }],
    ['discordName', 'text', 'Usuário do Discord', { dica: 'Seu usuário completo' }],
    ['playerAge', 'number', 'Idade', { meia: true, min: 16, max: 100 }],
    ['rpgExperience', 'select', 'Experiência com RPGs narrativos', { meia: true, opcoes: { nenhuma: 'Nenhuma experiência', pouca: 'Pouca (1-2 campanhas)', moderada: 'Moderada (3-5 campanhas)', muita: 'Muita (6+ campanhas)', mestre: 'Já fui mestre/narrador' } }],
    ['availability', 'select', 'Disponibilidade para as campanhas', { meia: true, opcoes: { pouca: 'Pouca (1-2 vezes por mês)', moderada: 'Moderada (1-2 vezes por semana)', alta: 'Alta (3+ vezes por semana)', varia: 'Varia conforme o período' } }],
    ['previousParticipation', 'select', 'Já participou do ARCHIRIDION?', { meia: true, opcoes: { nao: 'Não, primeira vez', 'sim-uma': 'Sim, uma temporada', 'sim-varias': 'Sim, várias temporadas', 'sim-beta': 'Sim, versões Beta/Alpha' } }],
    ['participationReason', 'textarea', 'Por que você deseja participar do ARCHIRIDION?', { dica: 'Seus motivos e expectativas' }],
  ] },
  { nome: 'Personagem', titulo: 'Identidade do personagem', campos: [
    ['charName', 'text', 'Nome e sobrenome do personagem', { nota: 'Precisa ser original: nomes de personagens que já existem serão rejeitados.' }],
    ['charNickname', 'text', 'Apelido do personagem', { livre: true, dica: 'Deixe vazio se não tiver' }],
    ['charGender', 'select', 'Gênero do personagem', { meia: true, opcoes: { masculino: 'Masculino', feminino: 'Feminino', 'nao-binario': 'Não-binário', outro: 'Outro', 'prefere-nao-dizer': 'Prefiro não especificar' } }],
    ['charAge', 'number', 'Idade do personagem', { meia: true, min: 16, max: 300, nota: 'Pode mudar para se encaixar na história.' }],
  ] },
  { nome: 'Origem', titulo: 'Origem e contexto', campos: [
    ['charOrigin', 'imagens', 'De onde vem o seu personagem?', { opcoes: { kadrax: 'Kadrax', kryphos: 'Kryphos', sylveris: 'Sylveris' } }],
  ] },
  { nome: 'Personalidade', titulo: 'Personalidade e psicologia', campos: [
    ['personalityTraits', 'textarea', 'Traços de personalidade'],
    ['virtues', 'textarea', 'Virtudes dominantes'],
    ['flaws', 'textarea', 'Defeitos ou falhas marcantes'],
    ['fears', 'textarea', 'Medos, traumas ou conflitos internos'],
    ['motivation', 'textarea', 'Motivação principal do personagem'],
    ['pressureReaction', 'textarea', 'Como ele reage sob pressão extrema?'],
  ] },
  { nome: 'Capacidades', titulo: 'Capacidades e limitações', campos: [
    ['abilities', 'textarea', 'Habilidades naturais ou aprendidas', { nota: 'Descreva de forma narrativa e original, sem copiar sistemas de outras obras.' }],
    ['limitations', 'textarea', 'Limitações físicas, mentais ou existenciais'],
    ['consequences', 'textarea', 'Consequências do uso excessivo dessas capacidades', { dica: 'Se não houver, escreva "nenhuma"' }],
  ] },
  { nome: 'História', titulo: 'História do personagem', campos: [
    ['lifeStory', 'textarea', 'Resumo da história de vida', { nota: 'Pode sofrer adaptações para se encaixar na narrativa.' }],
    ['lifeChangingEvent', 'textarea', 'Evento que mudou o rumo da vida dele'],
    ['irreversibleMistake', 'textarea', 'Perda, escolha ou erro irreversível que carrega'],
    ['currentSituation', 'textarea', 'O que o levou até o ponto atual da narrativa?'],
  ] },
  { nome: 'Mundo', titulo: 'Relação com o mundo de ARCHIRIDION', campos: [
    ['archiridionKnowledge', 'radio', 'O personagem conhece o conceito de ARCHIRIDION?', { opcoes: { sim: 'Sim', nao: 'Não', parcialmente: 'Parcialmente' } }],
    ['narrativeRole', 'textarea', 'Qual você imagina ser o papel dele na narrativa?'],
    ['acceptAdaptations', 'radio', 'Aceita adaptações na história para equilíbrio narrativo?', { opcoes: { sim: 'Sim', nao: 'Não', parcialmente: 'Só pequenas' } }],
  ] },
  { nome: 'Declaração', titulo: 'Declaração final', texto: `
    <p><b>Declaro que todo o conteúdo apresentado é original, não viola direitos autorais e foi criado exclusivamente para o RPG ARCHIRIDION.</b> As informações são de minha autoria ou tenho permissão para usá-las. Entendo que plágio resulta em desqualificação imediata.</p>
    <p><b>Estou ciente de que a inscrição não garante aprovação</b> e que a equipe MapleProjectSeries pode pedir ajustes ou fazer alterações narrativas e de balanceamento.</p>`, campos: [
    ['playerSignature', 'text', 'Assinatura (nome do jogador)', { meia: true }],
    ['submissionDate', 'date', 'Data', { meia: true }],
  ] },
];

const hoje = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

function campo([nome, tipo, pergunta, o = {}]) {
  const req = o.livre ? '' : 'required';
  const id = `fp-${nome}`;
  const dica = o.dica ? `placeholder="${esc(o.dica)}"` : '';
  const nota = o.nota ? `<small>${esc(o.nota)}</small>` : '';
  const classe = `fp-campo ${o.meia ? 'meia' : ''}`;
  if (tipo === 'radio' || tipo === 'imagens') {
    return `<fieldset class="${classe}"><legend>${esc(pergunta)}</legend><div class="fp-escolhas ${tipo === 'imagens' ? 'com-imagem' : ''}">
      ${Object.entries(o.opcoes).map(([v, t]) => `<label><input type="radio" name="${nome}" value="${v}" ${req}>${tipo === 'imagens' ? `<img src="${assetNovo(`faca-parte/${v}.webp`)}" alt="" draggable="false">` : ''}<span>${esc(t)}</span></label>`).join('')}
    </div>${nota}</fieldset>`;
  }
  let entrada;
  if (tipo === 'textarea') entrada = `<textarea id="${id}" name="${nome}" rows="3" ${dica} ${req}></textarea>`;
  else if (tipo === 'select') entrada = `<select id="${id}" name="${nome}" ${req}><option value="">Selecione...</option>${Object.entries(o.opcoes).map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select>`;
  else entrada = `<input id="${id}" name="${nome}" type="${tipo}" ${o.min ? `min="${o.min}" max="${o.max}"` : ''} ${dica} ${req} autocomplete="off">`;
  return `<div class="${classe}"><label for="${id}">${esc(pergunta)}${o.livre ? ' <i>(opcional)</i>' : ''}</label>${entrada}${nota}</div>`;
}

export const htmlFacaParte = () => `
  <section class="mm-faca" role="dialog" aria-modal="true" aria-label="Faça Parte" data-faca inert>
    <div class="fp-painel">
      <button type="button" class="fp-fechar" data-go="/home" data-hover data-sfx="tap" aria-label="Voltar"><img src="${ASSET.voltar}" alt="" draggable="false"></button>
      <div class="fp-lado"><img src="${assetNovo('faca-parte/o-que-e.webp')}" alt="O ARCHIRIDION é um RPG de ação e aventura desenvolvido pela MapleProjectSeries, lançado em 2020. O jogo se passa em um universo alternativo cuja existência é sustentada por um livro mágico conhecido como ARCHIRIDION." draggable="false"></div>
      <div class="fp-corpo">
        <h2>Formulário de inscrição</h2>
        <ol class="fp-passos">${ETAPAS.map((e, i) => `<li><button type="button" data-fp-ir="${i}" data-hover data-sfx="tap"><b>${i + 1}</b><span>${e.nome}</span></button></li>`).join('')}</ol>
        <form class="fp-form" novalidate>
          <div class="fp-rola">
            ${ETAPAS.map((e, i) => `<div class="fp-etapa" data-fp-etapa="${i}" hidden><h3>${e.titulo}</h3>${e.texto ? `<div class="fp-texto">${e.texto}</div>` : ''}<div class="fp-campos">${e.campos.map(campo).join('')}</div></div>`).join('')}
          </div>
          <p class="fp-aviso" role="alert"></p>
          <div class="fp-botoes">
            <button type="button" data-fp-voltar data-hover data-sfx="tap">Etapa anterior</button>
            <button type="submit" class="principal" data-hover data-sfx="tap"></button>
          </div>
        </form>
        <div class="fp-fim" hidden>
          <h3>Inscrição enviada!</h3>
          <p>Seu pacto com ARCHIRIDION foi assinado. A equipe MapleProjectSeries entrará em contato pelo Discord.</p>
          <button type="button" class="principal" data-go="/home" data-hover data-sfx="tap">Voltar para o Lobby</button>
        </div>
      </div>
    </div>
  </section>`;

/** @returns {{ mostrar: (aberto: boolean) => void }} */
export function ligarFacaParte(raiz) {
  const el = raiz.querySelector('[data-faca]');
  const form = el.querySelector('form');
  const etapas = [...el.querySelectorAll('[data-fp-etapa]')];
  const passos = [...el.querySelectorAll('[data-fp-ir]')];
  const aviso = el.querySelector('.fp-aviso');
  const seguinte = form.querySelector('[type="submit"]');
  const fim = el.querySelector('.fp-fim');
  let atual = 0;
  let chegou = 0;       // até onde a pessoa já passou: dá para voltar clicando nos números
  let enviando = false;

  const ir = (i) => {
    atual = i;
    chegou = Math.max(chegou, i);
    etapas.forEach((e, k) => { e.hidden = k !== i; });
    passos.forEach((p, k) => {
      p.disabled = k > chegou;
      p.classList.toggle('feito', k < i);
      if (k === i) p.setAttribute('aria-current', 'step'); else p.removeAttribute('aria-current');
    });
    form.querySelector('[data-fp-voltar]').style.visibility = i ? '' : 'hidden';
    seguinte.textContent = i === etapas.length - 1 ? 'Enviar inscrição' : 'Próxima etapa';
    form.querySelector('.fp-rola').scrollTop = 0;
    aviso.textContent = '';
  };
  /** Confere a etapa; marca o que falta e leva até o primeiro. */
  const conferir = (i) => {
    let primeiro = null;
    etapas[i].querySelectorAll('input, select, textarea').forEach((c) => {
      const vazio = c.required && !['radio', 'checkbox'].includes(c.type) && !c.value.trim();
      const ruim = vazio || !c.checkValidity();
      c.closest('.fp-campo').classList.toggle('is-errado', ruim);
      if (ruim) primeiro ||= { c, vazio: vazio || c.validity.valueMissing };
    });
    if (!primeiro) return true;
    if (i !== atual) ir(i);
    const { c, vazio } = primeiro;
    aviso.textContent = vazio ? 'Preencha os campos marcados para continuar.' : c.type === 'number' ? `A idade precisa ser um número de ${c.min} a ${c.max}.` : 'Confira os campos marcados.';
    c.focus();
    sfx('bloqueado');
    return false;
  };
  const novo = () => {
    form.reset();
    form.querySelectorAll('textarea').forEach((t) => { t.style.height = ''; });
    form.elements.submissionDate.value = hoje();
    form.querySelectorAll('.is-errado').forEach((x) => x.classList.remove('is-errado'));
    chegou = 0;
    form.hidden = false;
    fim.hidden = true;
    ir(0);
  };
  const enviar = async () => {
    if (enviando || !etapas.every((_, i) => conferir(i))) return;
    enviando = true;
    seguinte.disabled = true;
    seguinte.textContent = 'Enviando...';
    aviso.textContent = '';
    const dados = Object.fromEntries(new FormData(form));
    dados.charNickname = dados.charNickname.trim() || 'Não possui apelido';
    dados.timestamp = new Date().toISOString();
    dados.status = 'Pendente';
    try {
      // no-cors: a planilha não devolve resposta; só dá para saber que o pedido saiu
      await fetch(CONFIG.inscricao.url, { method: 'POST', mode: 'no-cors', body: JSON.stringify(dados) });
      form.hidden = true;
      fim.hidden = false;
      passos.forEach((p) => { p.disabled = true; p.classList.add('feito'); p.removeAttribute('aria-current'); });
    } catch (err) {
      console.error(err);
      aviso.textContent = 'Não foi possível enviar. Confira sua internet e tente de novo: suas respostas continuam aqui.';
      sfx('bloqueado');
    }
    enviando = false;
    seguinte.disabled = false;
    seguinte.textContent = 'Enviar inscrição';
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (atual === etapas.length - 1) enviar();
    else if (conferir(atual)) ir(atual + 1);
  });
  // a caixa de texto cresce com o que se escreve: quem rola é só o formulário (barra UpDown)
  const crescer = (t) => { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 4}px`; };
  form.addEventListener('input', (e) => {
    e.target.closest('.fp-campo')?.classList.remove('is-errado');
    if (e.target.matches('textarea')) crescer(e.target);
  });
  form.querySelector('[data-fp-voltar]').addEventListener('click', () => ir(atual - 1));
  passos.forEach((p, i) => p.addEventListener('click', () => ir(i)));
  novo();

  return {
    mostrar(aberto) {
      const jaEstava = !el.inert;
      el.inert = !aberto;
      if (aberto && !jaEstava) {
        if (!fim.hidden) novo();
        el.querySelector('.fp-fechar').focus({ preventScroll: true });
      }
    },
  };
}
