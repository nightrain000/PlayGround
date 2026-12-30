using UnityEngine;

namespace ArenaSanguinea
{
    [RequireComponent(typeof(Combatant), typeof(Rigidbody2D))]
    public sealed class EnemyCombatAI : MonoBehaviour
    {
        [SerializeField] private Combatant target;
        [SerializeField, Min(0f)] private float moveSpeed = 3.2f;
        [SerializeField, Min(0f)] private float preferredRange = 1.25f;
        [SerializeField, Min(0f)] private float attackRange = 1.7f;
        [SerializeField, Min(0.1f)] private float decisionInterval = 0.2f;
        [SerializeField, Range(0f, 1f)] private float guardChance = 0.15f;

        private Combatant combatant;
        private Rigidbody2D body;
        private float nextDecision;

        private void Awake()
        {
            combatant = GetComponent<Combatant>();
            body = GetComponent<Rigidbody2D>();
        }

        private void Start()
        {
            if (target == null)
            {
                Combatant[] combatants = FindObjectsOfType<Combatant>();
                foreach (Combatant candidate in combatants)
                    if (candidate != combatant && candidate.Faction == CombatFaction.Player)
                    {
                        target = candidate;
                        break;
                    }
            }
        }

        private void Update()
        {
            if (!combatant.IsAlive || target == null || !target.IsAlive) return;
            float dx = target.transform.position.x - transform.position.x;
            combatant.SetFacing(dx);
            if (Time.time < nextDecision) return;
            nextDecision = Time.time + decisionInterval;

            float distance = Mathf.Abs(dx);
            if (distance <= attackRange)
            {
                if (Random.value < guardChance && !target.IsGuarding)
                    combatant.BeginGuard();
                else
                {
                    combatant.EndGuard();
                    combatant.TryAttack(BodyPart.Torso);
                }
            }
            else
            {
                combatant.EndGuard();
                float direction = Mathf.Sign(dx);
                body.velocity = new Vector2(direction * moveSpeed * combatant.MoveMultiplier, body.velocity.y);
            }
        }

        private void FixedUpdate()
        {
            if (!combatant.IsAlive || target == null || !target.IsAlive) return;
            float distance = Mathf.Abs(target.transform.position.x - transform.position.x);
            if (distance <= preferredRange || combatant.IsStaggered || combatant.IsDisarmed)
                body.velocity = new Vector2(0f, body.velocity.y);
        }
    }
}
