using UnityEngine;

namespace ArenaSanguinea
{
    [RequireComponent(typeof(Combatant), typeof(Rigidbody2D))]
    public sealed class CombatInput : MonoBehaviour
    {
        [SerializeField, Min(0f)] private float moveSpeed = 5f;
        [SerializeField, Min(0f)] private float dodgeSpeed = 8f;
        [SerializeField, Min(0f)] private float dodgeDuration = 0.22f;
        [SerializeField] private KeyCode attackKey = KeyCode.J;
        [SerializeField] private KeyCode guardKey = KeyCode.K;
        [SerializeField] private KeyCode dodgeKey = KeyCode.L;
        [SerializeField] private KeyCode executeKey = KeyCode.E;

        private Combatant combatant;
        private Rigidbody2D body;
        private float dodgeEndsAt;
        private int dodgeDirection = 1;
        private bool isDodging;

        private void Awake()
        {
            combatant = GetComponent<Combatant>();
            body = GetComponent<Rigidbody2D>();
        }

        private void Update()
        {
            if (!combatant.IsAlive) return;

            float horizontal = Input.GetAxisRaw("Horizontal");
            if (Mathf.Abs(horizontal) > 0.01f) combatant.SetFacing(horizontal);

            BodyPart target = Input.GetKey(KeyCode.W) || Input.GetKey(KeyCode.UpArrow)
                ? BodyPart.Head
                : Input.GetKey(KeyCode.S) || Input.GetKey(KeyCode.DownArrow)
                    ? BodyPart.Leg
                    : BodyPart.Torso;

            if (Input.GetKeyDown(attackKey) || Input.GetButtonDown("Fire1"))
                combatant.TryAttack(target);

            if (Input.GetKeyDown(dodgeKey) || Input.GetKeyDown(KeyCode.Space))
            {
                if (combatant.TryDodge())
                {
                    dodgeDirection = Mathf.Abs(horizontal) > 0.01f ? (int)Mathf.Sign(horizontal) : combatant.Facing;
                    dodgeEndsAt = Time.time + dodgeDuration;
                    isDodging = true;
                }
            }

            if (Input.GetKey(executeKey)) TryExecuteNearby();

            if (Input.GetKey(guardKey) || Input.GetKey(KeyCode.LeftShift)) combatant.BeginGuard();
            else combatant.EndGuard();
        }

        private void FixedUpdate()
        {
            if (!combatant.IsAlive) return;
            if (isDodging && Time.time < dodgeEndsAt)
            {
                body.velocity = new Vector2(dodgeDirection * dodgeSpeed, body.velocity.y);
                return;
            }
            isDodging = false;
            float horizontal = Input.GetAxisRaw("Horizontal");
            float speed = combatant.IsStaggered || combatant.IsDisarmed ? 0f : moveSpeed * combatant.MoveMultiplier;
            body.velocity = new Vector2(horizontal * speed, body.velocity.y);
        }

        private void TryExecuteNearby()
        {
            Collider2D[] hits = Physics2D.OverlapCircleAll(transform.position, 1.4f);
            foreach (Collider2D hit in hits)
            {
                Combatant target = hit.GetComponentInParent<Combatant>();
                if (combatant.TryExecute(target)) break;
            }
        }
    }
}
