# ARENA SANGUÍNEA: GLADIADOR — GDD

**Versão:** 1.0 • **Gênero:** Beat 'em up / RPG / Hack and Slash 2D • **Plataforma-alvo:** PC e dispositivos móveis • **Engine:** Unity 2D

## 1. Visão geral

Um gladiador capturado luta para sobreviver às arenas romanas, conquistar fama e ouro e comprar sua liberdade. Combate lateral deliberado, leitura de animações e gestão de Fôlego são tão importantes quanto causar dano. O jogador escolhe entre uma vitória honrada e segura ou uma luta brutal que impressiona a multidão, rende mais ouro e fama, mas reduz a honra.

**Pilares:** combate legível e responsivo; risco versus recompensa; progressão visível do escravo ao campeão; arenas sombrias com identidade romana; violência estilizada em pixel art/pintura à mão, sem buscar realismo fotográfico.

## 2. Fantasia e narrativa

O protagonista começa acorrentado numa arena de madeira, sem nome e sem equipamento próprio. Cada vitória aumenta sua reputação e abre acesso a patrocinadores, armas e arenas maiores. A campanha termina quando ele reúne o preço da liberdade ou derrota o campeão imperial e conquista sua libertação diante de Roma.

A multidão é um sistema diegético: reage a esquivas, parries, combos, execuções e derrotas. O jogador pode vencer com honra (mais respeito e patrocínios) ou brutalidade (mais ouro e fama imediatos, menor honra). Nenhuma rota bloqueia o final; elas alteram preços, eventos e falas.

## 3. Loop principal

1. Escolher contrato/arena e equipamento.
2. Lutar em encontros de dificuldade crescente.
3. Receber ouro, fama, honra e reputação conforme desempenho.
4. Visitar a loja: comprar ou melhorar arma, armadura, escudo e elmo.
5. Gastar pontos de habilidade nos caminhos Berserker, Tanque ou Assassino.
6. Enfrentar o chefe da arena e desbloquear o próximo distrito.
7. Repetir até pagar a liberdade ou concluir a campanha do Coliseu.

Entre lutas, a loja também permite treinar e rever os atributos. A derrota não apaga a campanha: perde-se parte do ouro levado à arena e a reputação pode cair.

## 4. Combate

- **Movimento lateral:** corrida curta, salto opcional e posicionamento em profundidade mínima (linha de combate). Câmera acompanha o jogador e enquadra a arena.
- **Fôlego:** ataques, defesa e esquiva consomem recurso. Regenera fora de ações. Em zero, o personagem entra em exaustão: ataques mais lentos, defesa quebrável e esquiva indisponível.
- **Ataque:** armas definem dano, alcance, custo, velocidade, atordoamento e cadeia de golpes. Direcional para cima mira cabeça; neutro mira tronco/braços; para baixo mira pernas.
- **Parry:** no começo da defesa há uma janela curta. Um parry perfeito desarma/atordoa o agressor, recupera iniciativa e rende fama. Bloqueio comum reduz dano e consome Fôlego; sem Fôlego, a guarda quebra.
- **Dano localizado:** cabeça recebe dano elevado; braço ferido reduz pressão ofensiva; perna ferida reduz mobilidade. Partes incapacitadas acionam eventos visuais e de gameplay. Desmembramentos são representados com efeitos estilizados e opção de reduzir/desligar gore.
- **Finalização:** inimigo abaixo do limiar de vida pode ser executado se estiver próximo e vulnerável. Animação contextual, invulnerabilidade breve e recompensa de fama; execução brutal reduz honra.
- **Sinais claros:** antecipação, brilho/ícone de ataque, som de metal no parry e feedback de impacto. Acessibilidade: intensidade de sangue, tremor, flashes e assistência de timing ajustáveis.

## 5. Inimigos iniciais

| Inimigo | Papel e padrão | Vida | Dano base | Fôlego/guarda | Recompensa base |
|---|---|---:|---:|---:|---:|
| **Recruta do Ludus** | Básico de espada curta; avança, golpe simples e guarda baixa. Excelente para ensinar parry. | 70 | 10 | 45 | 12 ouro / 8 fama |
| **Vélite da Rede** | Controle de espaço; lança rede em linha curta que reduz movimento, depois estoca com gládio. Frágil e vulnerável após errar. | 55 | 8 (rede) / 13 (estocada) | 30 | 15 ouro / 10 fama |
| **Veterano Murmillo** | Elites de escudo e espada; aproxima-se protegido, golpeia pesado e pune ataques frontais. Quebra a guarda com ataques carregados. | 125 | 17 | 90 | 28 ouro / 20 fama |

A primeira arena apresenta um Recruta por vez; depois introduz o Vélite e combina pares. O Veterano fecha o tutorial como mini-chefe. Feras e chefes maiores entram a partir da segunda arena.

## 6. Armas iniciais

Atributos são valores de protótipo para balanceamento (0–100 em velocidade/atordoamento); alcance em unidades Unity. DPS efetivo depende das janelas de ataque e do Fôlego.

| Arma | Dano | Alcance | Custo de Fôlego | Velocidade | Atordoamento | Moveset / identidade |
|---|---:|---:|---:|---:|---:|---|
| **Espada curta** | 16 | 1,35 | 12 | 82 | 25 | Rápida, combo de três cortes, baixo alcance, ótima recuperação. Arma inicial comum. |
| **Gládio** | 22 | 1,55 | 17 | 68 | 40 | Estocadas precisas, bônus contra alvo exposto; combo curto e eficiente. |
| **Tridente + rede** | 18 | 2,10 | 22 | 48 | 55 | Maior alcance; estocada lenta. Habilidade secundária lança rede e imobiliza brevemente (recarga própria). |

**Progressão de equipamento:** melhorias aumentam um atributo por nível e alteram aparência/material. Armadura reduz dano recebido, mas pode reduzir velocidade; escudo amplia janela de bloqueio/parry e permite investida; elmo reduz dano de cabeça.

## 7. Progressão RPG

- **Berserker:** Rodopio Sangrento, dano crescente com vida baixa, recuperação de Fôlego em abates.
- **Tanque:** Investida com Escudo, guarda reforçada, menor custo de bloqueio e resistência a quebra de postura.
- **Assassino:** passo evasivo, bônus em ataques pelas costas, execução eficiente e críticos em membros expostos.
- **Atributos:** Vida, Fôlego máximo/regeneração, Poder, Defesa e Controle de postura.
- **Moedas:** Ouro compra equipamento; Fama desbloqueia contratos, arenas e patrocinadores; Honra afeta preços, diálogos e reação da plateia.
- **Loja:** quatro categorias (armas, armaduras, escudos, elmos), melhoria por níveis e comparação antes/depois.

## 8. Arenas e campanha

1. **Ludus de madeira:** arena pequena, arquibancada de escravos, tutorial e lutas de treino.
2. **Fosso de areia:** arena de província, armadilhas simples e feras.
3. **Anfiteatro de Capua:** multidão maior, eventos e adversários em dupla.
4. **Coliseu de Roma:** cenário monumental, chefes, contratos imperiais e decisão final sobre liberdade.

Cada arena altera paleta, arquitetura, reação da multidão e regras de encontro. Chefes têm fases, ataques telegrafados e vulnerabilidades; não são apenas inimigos com mais vida.

## 9. Direção audiovisual

Pixel art detalhada ou pintura à mão com silhuetas fortes, luz quente de tochas contra sombras frias, pedra, madeira, bronze e areia. Sangue em vermelho escuro, legível sem cobrir telegráficos. Câmera lateral com parallax e limites de arena. Música orquestral sombria com tambores de guerra; camadas musicais sobem com combo, perigo e entrada do chefe. Efeitos sonoros distintos para defesa, parry, armadura, carne e exaustão.

## 10. Interface e controles (padrão sugerido)

- Teclado: A/D mover, Espaço esquivar, J atacar, K segurar defesa, W/S mirar, E executar/interagir.
- Controle: stick esquerdo mover/mirar, X atacar, LB defender, B esquivar, Y executar.
- HUD: Vida, Fôlego, arma equipada, estado de postura, indicador de execução, ouro/fama/honra e telegráfico do inimigo.
- Mobile: botões grandes reposicionáveis e opção de assistência de bloqueio; HUD respeita áreas seguras.

## 11. Escopo do protótipo

**Vertical slice:** uma arena, personagem, três inimigos iniciais, três armas, ataque direcional, guarda/parry, esquiva, fôlego, dano localizado, finalização contextual, recompensa e loja simples. Árvore de habilidades e arenas adicionais entram depois de validar o combate. Dados de armas/inimigos devem ser assets configuráveis; animações e VFX são acionados por eventos, desacoplados do núcleo de combate.

**Critérios de sucesso:** controles responsivos; ataques inimigos legíveis; parry percebido como habilidade; armas com escolhas distintas; economia entendida sem tutorial longo; opção de gore acessível; protótipo jogável em teclado/controle e tela touch.
