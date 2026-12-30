# Base Unity 2D — Arena Sanguínea

Scripts em `Assets/Scripts/Combat` podem ser copiados para `Assets/Scripts/Combat` de um projeto Unity 2D (Unity 2021.3+). Eles usam o Input Manager clássico do Unity. Configure **Project Settings → Player → Active Input Handling** como `Input Manager` ou `Both`.

## Scripts

- `WeaponData.cs`: dados de arma como `ScriptableObject`.
- `Combatant.cs`: vida, Fôlego, ataques, hitbox, dano localizado, guarda, parry, desarme, stagger, esquiva com invulnerabilidade breve e execução.
- `CombatInput.cs`: exemplo de controle de teclado e movimento lateral.
- `EnemyCombatAI.cs`: IA mínima para perseguir, defender e atacar.

## Montagem rápida da cena

1. Crie um projeto **2D Core** e importe os scripts. No jogador e em cada inimigo, adicione `Rigidbody2D` (Gravity Scale 3, Freeze Rotation Z), um `Collider2D`, `Combatant` e o collider numa layer incluída em `Hittable Layers`.
2. Defina `Faction = Player` para o protagonista e `Faction = Enemy` para adversários. Atribua uma arma ao campo `Equipped Weapon`. Para o jogador, adicione `CombatInput`; para os adversários, adicione `EnemyCombatAI` e, opcionalmente, arraste o jogador no campo `Target`.
3. Crie assets em **Assets → Create → Arena Sanguinea → Weapon**. Preencha os valores de armas da tabela no `GDD_ARENA_SANGUINEA.md` (espada curta: 16 dano, 1.35 alcance, 12 custo; gládio: 22, 1.55, 17; tridente: 18, 2.10, 22). Os campos de tempo, recuo e multiplicadores vêm com defaults editáveis.
4. Posicione o hitbox ao nível do torso. `Hit Origin` é opcional: se não atribuído, usa a posição do personagem, alcance e offset vertical. Ajuste `Hitbox Size`, `Hittable Layers` e `Range` na Scene view.
5. Faça assinaturas dos eventos de `Combatant` para ligar HUD (`StaminaChanged`), animações/VFX (`Damaged`, `LimbDisabled`, `PerfectParry`, `ExecutionTriggered`) e economia (`Defeated`). O núcleo não depende de Animator nem de assets externos.
6. Use as teclas **A/D** ou setas para mover, **J** para atacar, **W/S** para mirar cabeça/perna, **K** ou **Shift** para defender, **L/Espaço** para esquivar e **E** perto de um inimigo vulnerável para executar.

## Notas do protótipo

- O ataque resolve um acerto por janela; ligue animação e efeitos por eventos conforme evoluir o moveset.
- O `BodyPart` escolhido é a mira direcional. Um projeto final deve usar hitboxes separadas por membro para validar a geometria do golpe.
- A execução base encerra o alvo elegível instantaneamente e emite evento. Substitua por uma sequência de animação sincronizada antes de produção.
- `LimbDisabled` comunica incapacidade para a camada de apresentação/gameplay; conecte VFX estilizados e opções de intensidade de gore sem acoplar isso ao dano.
- Configure sorting layers, câmera ortográfica lateral, limites de arena e gravidade conforme o prefab. O `EnemyCombatAI` é deliberadamente simples e serve como ponto de partida, não como IA final.
