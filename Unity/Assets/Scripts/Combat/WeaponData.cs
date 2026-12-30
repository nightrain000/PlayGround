using UnityEngine;

namespace ArenaSanguinea
{
    public enum WeaponType { ShortSword, Gladius, TridentNet, DoubleAxe, Spear }
    public enum BodyPart { Head, Torso, Arm, Leg }

    [CreateAssetMenu(menuName = "Arena Sanguinea/Weapon", fileName = "Weapon_")]
    public sealed class WeaponData : ScriptableObject
    {
        [Header("Identity")]
        public string displayName = "Espada curta";
        public WeaponType type = WeaponType.ShortSword;

        [Header("Combat stats")]
        [Min(1f)] public float damage = 16f;
        [Min(0.1f)] public float range = 1.35f;
        [Min(0f)] public float staminaCost = 12f;
        [Min(0.05f)] public float attackDuration = 0.42f;
        [Min(0f)] public float activeTime = 0.12f;
        [Min(0f)] public float knockback = 3f;
        [Range(0f, 1f)] public float armorPierce = 0.05f;
        [Min(0f)] public float disarmDuration = 1.25f;

        [Header("Directional modifiers")]
        [Min(1f)] public float headMultiplier = 1.5f;
        [Min(0f)] public float armMultiplier = 0.8f;
        [Min(0f)] public float legMultiplier = 0.9f;

        private void OnValidate()
        {
            attackDuration = Mathf.Max(0.05f, attackDuration);
            activeTime = Mathf.Clamp(activeTime, 0.01f, attackDuration);
        }
    }
}
