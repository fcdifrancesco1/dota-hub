---
name: DotaHub Brasil
description: O portal definitivo do Dota 2 competitivo em português
colors:
  canvas: "#0B0E12"
  surface: "#12171D"
  surface-raised: "#1A2028"
  surface-hover: "#232A34"
  line: "#2A323D"
  line-strong: "#3A4450"
  panel-top: "#1B2129"
  panel-bottom: "#11151B"
  ink: "#E1E6F0"
  ink-bright: "#FFFFFF"
  ink-muted: "#9CA3AF"
  heading-silver: "#C9CED6"
  tab-idle: "#8B94A1"
  aegis-amber: "#F59E0B"
  aegis-amber-text: "#FBBF24"
  radiant-green: "#34D399"
  dire-red: "#FB7185"
  live-red: "#EF4444"
  stream-purple: "#C084FC"
  info-cyan: "#22D3EE"
  play-green-top: "#3E7F38"
  play-green-bottom: "#2A5A27"
  play-green-rim: "#5E9E52"
  play-green-ink: "#EAF6E4"
  light-canvas: "#FBF7F0"
  light-accent-navy: "#023266"
typography:
  display:
    fontFamily: "Segoe UI Variable Display, Segoe UI Variable, Segoe UI, -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Segoe UI Variable Text, Segoe UI Variable, Segoe UI, -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
  title:
    fontFamily: "Segoe UI Variable Text, Segoe UI Variable, Segoe UI, -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "Segoe UI Variable Text, Segoe UI Variable, Segoe UI, -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Segoe UI Variable Text, Segoe UI Variable, Segoe UI, -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 500
    lineHeight: 1.4
  section-heading:
    fontFamily: "Segoe UI Variable Text, Segoe UI Variable, Segoe UI, -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    letterSpacing: "0.14em"
  scoreboard:
    fontFamily: "Segoe UI Variable Text, Segoe UI Variable, Segoe UI, -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 600
    lineHeight: 1
    fontFeature: "tnum"
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  gutter-mobile: "16px"
  gutter-tablet: "24px"
  gutter-desktop: "32px"
  container-max: "1680px"
components:
  button-play:
    backgroundColor: "{colors.play-green-top}"
    textColor: "{colors.play-green-ink}"
    rounded: "{rounded.sm}"
    padding: "10px 20px"
  button-selected:
    backgroundColor: "{colors.aegis-amber}"
    textColor: "#000000"
    rounded: "{rounded.lg}"
    padding: "10px 16px"
  button-idle:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.lg}"
    padding: "10px 16px"
  button-idle-hover:
    backgroundColor: "{colors.surface-hover}"
    textColor: "{colors.ink-bright}"
  chip:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  panel:
    backgroundColor: "{colors.panel-top}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "20px"
  nav-tab:
    textColor: "{colors.tab-idle}"
    typography: "{typography.section-heading}"
    padding: "0 16px"
  nav-tab-active:
    textColor: "{colors.ink-bright}"
---

# Design System: DotaHub Brasil

<!-- impeccable:design-map -->
Name: DotaHub Brasil
Colors: primary: aegis-amber #F59E0B; secondary: radiant-green #34D399; tertiary: stream-purple #C084FC; neutral: canvas #0B0E12; primary: aegis-amber-text #FBBF24; primary: light-accent-navy #023266 (+20 more in the sidecar)
Fonts: Segoe UI Variable Display (display); Segoe UI Variable Text (headline, title, body, label, section-heading, scoreboard)
Spacing: xs 4px, sm 8px, md 12px, lg 16px, xl 24px, gutter-mobile 16px, gutter-tablet 24px, gutter-desktop 32px, container-max 1680px
Radius: sm 8px, md 12px, lg 16px, xl 24px, pill 9999px
North Star: "O cliente do Dota"
Rules:
- The Two Sides Rule. Verde e vermelho são Radiant e Dire (ou ganho e perda).
- The One Amber Rule. Só o item selecionado ganha o fundo âmbar.
- The Live Red Rule. O vermelho #EF4444 com ponto pulsando significa "acontecendo agora".
- The Tabular Score Rule. Todo número que se compara com outro (placar, abates, ouro, tempo) usa algarismos de largura fixa.
- The Client Caps Rule. Caixa alta espaçada só em abas, títulos de seção e no botão de jogar.
- The Light Thread Rule. Painel e botão principal têm um fio de luz de 1px no topo (inset branco a 4 a 18%).
- The Quiet Hover Rule. Hover não levanta nem brilha: a borda clareia (até rgba(255,255,255,0.2)) ou o fundo sobe um degrau.
Elevation:
- Painel: inset 0 1px 0 rgba(255,255,255,0.04), 0 10px 30px rgba(0,0,0,0.35)
- Cartão flutuante: 0 8px 24px -12px rgba(0,0,0,0.6)
- Chanfro do botão de jogar: inset 0 1px 0 rgba(255,255,255,0.18), 0 0 0 1px rgba(0,0,0,0.55)
Don't:
- Don't usar verde ou vermelho fora de Radiant, Dire, ganho, perda e ao vivo.
- Don't deixar mais de um item âmbar selecionado na mesma barra.
- Don't pular, escalar ou brilhar no hover; só a borda clareia ou o fundo sobe um degrau.
- Don't mostrar uma série atrasada ou parada em vermelho de ao vivo; ela fica em cinza.
- Don't criar telas que só funcionem no tema claro; o escuro é a referência.
Do:
- Do colocar painéis grandes sobre o gradiente #1B2129 → #11151B, com linha de 1px e o fio de luz no topo.
- Do usar caixa alta com 0.14 a 0.18em de espaçamento em abas, títulos de seção e no botão de jogar.
- Do usar algarismos de largura fixa em placares, abates, ouro e tempos.
- (+2 more)
Full: .impeccable/design-full.md (read a section when you need its detail)
