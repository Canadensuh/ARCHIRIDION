/**
 * Endereço dos assets do Supabase Storage (bucket `assets`).
 *   asset('tela-inicial/graficos/gancho.png')
 *     → https://<projeto>.supabase.co/storage/v1/object/public/assets/tela-inicial/graficos/gancho.png
 * Sem CONFIG.assets.url, usa a cópia local em assets-supabase/ (útil para testar offline).
 */
import { CONFIG } from '../config.js';

const BASE = (CONFIG.assets?.url || 'assets-supabase').replace(/\/+$/, '');

export const asset = (caminho) =>
  `${BASE}/${String(caminho).replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/')}`;

/**
 * Assets NOVOS, que ainda não foram enviados ao Supabase: usam a cópia do próprio site (assets-supabase/).
 * Depois de rodar `python tools/enviar-assets.py`, troque a linha por: export const assetNovo = asset;
 */
export const assetNovo = (caminho) => `assets-supabase/${caminho}`;

/** Assets da Tela Inicial (caminhos iguais aos da pasta assets-supabase/). */
export const ASSET = {
  arc: asset('marca/arc.ico') + '?v=2',   // favicon = ARC Icon Logo
  logo: asset('marca/archiridion-logo.webp') + '?v=3',   // Archiridion New Logo (1600×571)
  maple: asset('marca/mapleprojectseries-logo.png'),
  botaoMenu: asset('tela-inicial/botoes/botao-main-menu.png'),
  newsEsquerda: asset('tela-inicial/botoes/news-botao-esquerda.png'),
  newsDireita: asset('tela-inicial/botoes/news-botao-direita.png'),
  gancho: asset('tela-inicial/graficos/gancho.png'),
  optionsTitle: asset('tela-inicial/graficos/options-title.webp'),   // OptionsTitle (482×127): placa do título dos painéis
  selectPanel: asset('tela-inicial/contrato/select-character-panel.webp'),   // SelectCharacterPanel (2020×1054)
  cardBrilho: asset('tela-inicial/contrato/card-brilho.webp'),   // Card_Brilho: em volta do crachá selecionado
  voltar: asset('tela-inicial/contrato/voltar.webp'),            // botão Voltar (canto esquerdo superior do Contrato)
  cadeado: asset('tela-inicial/contrato/cadeado.webp'),          // cadeado dos personagens bloqueados
  configTable: asset('tela-inicial/graficos/configuration-table.webp'),   // ConfigurationTable (1354×903)
  correnteVertical: 'mesa/imagens/corrente/corrente-vertical.webp',         // a MESMA corrente que segura as HABILIDADES (Contratos)
  ganchoRight: asset('tela-inicial/graficos/gancho-right.webp'),   // Gancho_Right (segura o NEWS pela direita)
  newsBorda: asset('tela-inicial/graficos/news-overlay.webp'),   // NewsOverlay (1024×390); a antiga era news-borda-anuncios.png
  newsNovo: asset('tela-inicial/graficos/news-selo-novo.png'),
  newsDisplay: asset('tela-inicial/graficos/news-display.webp'),   // NewsDisplay (balão do título NEWS)
  newsCam: asset('tela-inicial/graficos/news-cam.webp') + '?v=2',   // NewsCam (400×305): a câmera que filma o NEWS
  suporteMac: asset('tela-inicial/graficos/suporte-mac.png'),
  suporteFem: asset('tela-inicial/graficos/suporte-fem.png'),
  securitySquare: asset('tela-inicial/graficos/security-square.webp') + '?v=2',   // moldura atrás da logo MapleProjectSeries
  garra: asset('tela-inicial/graficos/garra.webp'),                       // segura a moldura de baixo
  tvOverlay: asset('tela-inicial/graficos/tv-overlay.webp'),             // moldura (TV) do chat no canto inferior direito
  microfone: asset('tela-inicial/graficos/microfone.webp'),              // em cima da TV, canto superior direito
  perfil: {
    placa: asset('tela-inicial/perfil/red-profile-table.webp'),     // Red Profile Table (1005×192)
    online: asset('tela-inicial/perfil/online-button.webp'),        // OnlineButton
    convite: asset('tela-inicial/perfil/invite-button.webp'),       // InviteButton
    opcoes: asset('tela-inicial/perfil/options-table.webp'),        // OptionsTable (764×129)
    srShiranui: asset('tela-inicial/perfil/sr-shiranui.webp'),      // foto de perfil: Sr. Shiranui
    lunacy: asset('interface/lunacy/lunacy-painel.png'),            // painel do LUNACY (o mesmo das fichas)
  },
  icones: {
    monitor: asset('tela-inicial/icones/camera.webp'),          // Sala de Controle
    vault: asset('tela-inicial/icones/cofre.webp'),             // O Cofre de Edgar
    megafone: asset('tela-inicial/icones/anuncios.webp'),       // Avisos
    envelope: asset('tela-inicial/icones/mensagens.webp'),      // Mensagens
    box: asset('tela-inicial/icones/loja.webp'),                // Loja (Shop)
    config: asset('tela-inicial/icones/configuracoes.webp'),    // Configurações
  },
};

/** Pré-carrega imagens (evita o "pisca" ao entrar na tela). */
export function precarregar(urls) {
  urls.forEach((u) => { const i = new Image(); i.decoding = 'async'; i.src = u; });
}
