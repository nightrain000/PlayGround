using System;
using UnityEngine;

namespace ArenaSanguinea
{
    public enum CombatFaction { Player, Enemy, Neutral }

    [RequireComponent(typeof(Rigidbody2D))]
    public sealed class Combatant : MonoBehaviour
    {
        [Header("Identity")]
        [SerializeField] private CombatFaction faction = CombatFaction.Enemy;
        [SerializeField] private WeaponData equippedWeapon;

        [Header("Vitals")]
        [SerializeField, Min(1f)] private float maxHealth = 100f;
        [SerializeField, Min(1f)] private float maxStamina = 100f;
        [SerializeField, Min(0f)] private float staminaRecovery = 18f;
        [SerializeField, Range(0f, 0.9f)] private float blockReduction = 0.7f;
        [SerializeField, Min(0f)] private float armor = 0f;

        [Header("Posture / parry")]
        [SerializeField, Min(0f)] private float parryWindow = 0.20f;
        [SerializeField, Min(0f)] private float blockStaminaCost = 10f;
        [SerializeField, Min(0f)] private float parryStaminaReward = 15f;

        [Header("Localized damage")]
        [SerializeField, Min(1f)] private float headHealth = 30f;
        [SerializeField, Min(1f)] private float armHealth = 35f;
        [SerializeField, Min(1f)] private float legHealth = 40f;
        [SerializeField, Min(0f)] private float crippleMoveMultiplier = 0.55f;

        [Header("Hit detection")]
        [SerializeField] private LayerMask hittableLayers = ~0;
        [SerializeField] private Vector2 hitboxSize = new Vector2(0.9f, 1.1f);
        [SerializeField] private float hitboxVerticalOffset = 0.9f;
        [SerializeField] private Transform hitOrigin;

        public event Action<Combatant> Defeated;
        public event Action<Combatant, BodyPart, float> Damaged;
        public event Action<Combatant> PerfectParry;
        public event Action<Combatant> ExecutionTriggered;
        public event Action<Combatant, BodyPart> LimbDisabled;
        public event Action<float> StaminaChanged;

        public CombatFaction Faction => faction;
        public WeaponData EquippedWeapon => equippedWeapon;
        public float Health { get; private set; }
        public float Stamina { get; private set; }
        public float Health01 => maxHealth <= 0f ? 0f : Health / maxHealth;
        public float Stamina01 => maxStamina <= 0f ? 0f : Stamina / maxStamina;
        public int Facing { get; private set; } = 1;
        public bool IsAlive { get; private set; } = true;
        public bool IsGuarding { get; private set; }
        public bool IsInvulnerable => Time.time < dodgeInvulnerableUntil;
        public bool IsDisarmed => Time.time < disarmedUntil;
        public bool IsStaggered => Time.time < staggeredUntil;
        public float MoveMultiplier => legDisabled ? crippleMoveMultiplier : 1f;

        private Rigidbody2D body;
        private float guardStartedAt = -10f;
        private float disarmedUntil;
        private float staggeredUntil;
        private float dodgeInvulnerableUntil;
        private float attackReadyAt;
        private float nextAttackHitAt;
        private float attackHitUntil;
        private WeaponData activeAttackWeapon;
        private BodyPart attackTargetPart = BodyPart.Torso;
        private bool attackHitResolved;
        private float currentArmHealth;
        private float currentLegHealth;
        private bool armDisabled;
        private bool legDisabled;

        private void Awake()
        {
            body = GetComponent<Rigidbody2D>();
            Health = maxHealth;
            Stamina = maxStamina;
            currentArmHealth = armHealth;
            currentLegHealth = legHealth;
        }

        private void Update()
        {
            if (!IsAlive) return;
            if (!IsGuarding && Time.time >= staggeredUntil)
                SetStamina(Stamina + staminaRecovery * Time.deltaTime);

            if (activeAttackWeapon != null && !attackHitResolved &&
                Time.time >= nextAttackHitAt && Time.time <= attackHitUntil)
                ResolveAttackHit();

            if (activeAttackWeapon != null && Time.time > attackHitUntil)
                activeAttackWeapon = null;
        }

        public void SetWeapon(WeaponData weapon) => equippedWeapon = weapon;

        public void SetFacing(float horizontalDirection)
        {
            if (Mathf.Abs(horizontalDirection) < 0.01f) return;
            Facing = horizontalDirection > 0f ? 1 : -1;
        }

        public bool TryAttack(BodyPart targetPart = BodyPart.Torso)
        {
            if (!IsAlive || equippedWeapon == null || IsDisarmed || IsStaggered || IsGuarding ||
                Time.time < attackReadyAt || Stamina < equippedWeapon.staminaCost)
                return false;

            SetStamina(Stamina - equippedWeapon.staminaCost);
            activeAttackWeapon = equippedWeapon;
            attackTargetPart = targetPart;
            attackReadyAt = Time.time + equippedWeapon.attackDuration;
            nextAttackHitAt = Time.time + equippedWeapon.attackDuration * 0.28f;
            attackHitUntil = nextAttackHitAt + equippedWeapon.activeTime;
            attackHitResolved = false;
            return true;
        }

        public bool BeginGuard()
        {
            if (!IsAlive || IsDisarmed || IsStaggered || Stamina <= 0f) return false;
            if (!IsGuarding) guardStartedAt = Time.time;
            IsGuarding = true;
            return true;
        }

        public void EndGuard() => IsGuarding = false;

        public bool TryDodge(float staminaCost = 22f, float invulnerabilityDuration = 0.28f)
        {
            if (!IsAlive || IsDisarmed || IsStaggered || Stamina < staminaCost) return false;
            SetStamina(Stamina - staminaCost);
            dodgeInvulnerableUntil = Time.time + invulnerabilityDuration;
            activeAttackWeapon = null;
            attackReadyAt = Mathf.Max(attackReadyAt, Time.time + 0.12f);
            return true;
        }

        public bool ReceiveHit(float rawDamage, BodyPart part, Combatant attacker, WeaponData sourceWeapon = null)
        {
            if (!IsAlive || IsInvulnerable || rawDamage <= 0f) return false;
            if (attacker == this || (attacker != null && attacker.Faction == faction && faction != CombatFaction.Neutral)) return false;

            if (IsGuarding && attacker != null && IsFacing(attacker.transform.position.x - transform.position.x))
            {
                bool perfect = Time.time - guardStartedAt <= parryWindow;
                if (perfect)
                {
                    float disarm = sourceWeapon != null ? sourceWeapon.disarmDuration : 1f;
                    attacker.Disarm(disarm);
                    attacker.ApplyStagger(disarm);
                    SetStamina(Stamina + parryStaminaReward);
                    PerfectParry?.Invoke(attacker);
                    return false;
                }

                if (Stamina >= blockStaminaCost)
                {
                    SetStamina(Stamina - blockStaminaCost);
                    rawDamage *= 1f - blockReduction;
                }
                else
                {
                    IsGuarding = false;
                    ApplyStagger(0.65f); // Guard break when exhausted.
                }
            }

            float multiplier = part == BodyPart.Head && sourceWeapon != null ? sourceWeapon.headMultiplier : 1f;
            if (part == BodyPart.Arm && sourceWeapon != null) multiplier = sourceWeapon.armMultiplier;
            if (part == BodyPart.Leg && sourceWeapon != null) multiplier = sourceWeapon.legMultiplier;
            float finalDamage = Mathf.Max(1f, rawDamage * multiplier - armor);
            Health = Mathf.Max(0f, Health - finalDamage);
            ApplyLocalizedDamage(part, finalDamage);
            Damaged?.Invoke(attacker, part, finalDamage);
            if (Health <= 0f) Die();
            return true;
        }

        public void ApplyWeaponHit(Combatant target, BodyPart part)
        {
            if (target == null || activeAttackWeapon == null || target == this) return;
            float armPenalty = armDisabled ? 0.65f : 1f;
            if (!target.ReceiveHit(activeAttackWeapon.damage * armPenalty, part, this, activeAttackWeapon)) return;
            Vector2 impulse = new Vector2(Facing * activeAttackWeapon.knockback, 0f);
            if (target.body != null && target.IsAlive) target.body.AddForce(impulse, ForceMode2D.Impulse);
        }

        public bool TryExecute(Combatant target)
        {
            if (!IsAlive || target == null || target == this || !target.IsAlive ||
                target.Faction == faction || target.Health01 > 0.22f || !target.IsStaggered ||
                Vector2.Distance(transform.position, target.transform.position) > 1.4f ||
                !IsFacing(target.transform.position.x - transform.position.x)) return false;

            target.Health = 0f;
            target.Die();
            ExecutionTriggered?.Invoke(target);
            return true;
        }

        public void Disarm(float duration)
        {
            disarmedUntil = Mathf.Max(disarmedUntil, Time.time + duration);
            activeAttackWeapon = null;
            attackReadyAt = Mathf.Max(attackReadyAt, disarmedUntil);
        }

        public void ApplyStagger(float duration)
        {
            staggeredUntil = Mathf.Max(staggeredUntil, Time.time + duration);
            activeAttackWeapon = null;
            IsGuarding = false;
        }

        private void ResolveAttackHit()
        {
            Vector2 origin = hitOrigin != null ? (Vector2)hitOrigin.position :
                (Vector2)transform.position + new Vector2(Facing * activeAttackWeapon.range * 0.5f, hitboxVerticalOffset);
            Vector2 size = new Vector2(Mathf.Max(hitboxSize.x, activeAttackWeapon.range), hitboxSize.y);
            Collider2D[] hits = Physics2D.OverlapBoxAll(origin, size, 0f, hittableLayers);
            attackHitResolved = true;
            foreach (Collider2D hit in hits)
            {
                if (hit == null) continue;
                Combatant target = hit.GetComponentInParent<Combatant>();
                if (target == null || target == this || !target.IsAlive) continue;
                if (target.Faction == faction && faction != CombatFaction.Neutral) continue;
                float deltaX = target.transform.position.x - transform.position.x;
                if (Mathf.Sign(deltaX) != Facing) continue;
                ApplyWeaponHit(target, attackTargetPart);
            }
        }

        private void ApplyLocalizedDamage(BodyPart part, float damage)
        {
            if (part == BodyPart.Arm && !armDisabled)
            {
                currentArmHealth -= damage;
                if (currentArmHealth <= 0f)
                {
                    armDisabled = true;
                    LimbDisabled?.Invoke(this, part);
                }
            }
            else if (part == BodyPart.Leg && !legDisabled)
            {
                currentLegHealth -= damage;
                if (currentLegHealth <= 0f)
                {
                    legDisabled = true;
                    LimbDisabled?.Invoke(this, part);
                }
            }
            else if (part == BodyPart.Head && damage >= headHealth)
            {
                // Subscribe to Damaged/LimbDisabled (or add a head flag) to trigger art/VFX.
                LimbDisabled?.Invoke(this, part);
            }
        }

        private bool IsFacing(float directionToTarget) => Mathf.Sign(directionToTarget) == Facing;

        private void SetStamina(float value)
        {
            Stamina = Mathf.Clamp(value, 0f, maxStamina);
            StaminaChanged?.Invoke(Stamina01);
            if (Stamina <= 0f) IsGuarding = false;
        }

        private void Die()
        {
            if (!IsAlive) return;
            IsAlive = false;
            IsGuarding = false;
            activeAttackWeapon = null;
            body.velocity = Vector2.zero;
            Defeated?.Invoke(this);
        }

        private void OnDrawGizmosSelected()
        {
            if (activeAttackWeapon == null && equippedWeapon == null) return;
            WeaponData weapon = activeAttackWeapon != null ? activeAttackWeapon : equippedWeapon;
            Vector2 origin = hitOrigin != null ? (Vector2)hitOrigin.position :
                (Vector2)transform.position + new Vector2(Facing * weapon.range * 0.5f, hitboxVerticalOffset);
            Gizmos.color = Color.red;
            Gizmos.DrawWireCube(origin, new Vector3(Mathf.Max(hitboxSize.x, weapon.range), hitboxSize.y, 0f));
        }
    }
}
