using UnityEngine;

namespace WildlandSurvival.Player
{
    [RequireComponent(typeof(CharacterController))]
    public sealed class SurvivalPlayerController : MonoBehaviour
    {
        [SerializeField] private Transform cameraPivot;
        [SerializeField, Min(0f)] private float moveSpeed = 4.5f;
        [SerializeField, Min(0f)] private float lookSensitivity = 2f;
        [SerializeField, Min(0f)] private float gravity = 20f;
        [SerializeField, Range(0f, 89f)] private float maxPitch = 80f;

        private CharacterController character;
        private float verticalSpeed;
        private float pitch;

        private void Awake()
        {
            character = GetComponent<CharacterController>();
            if (cameraPivot == null && Camera.main != null)
                cameraPivot = Camera.main.transform;
        }

        private void Update()
        {
            if (cameraPivot == null) return;

            float mouseX = Input.GetAxisRaw("Mouse X") * lookSensitivity;
            float mouseY = Input.GetAxisRaw("Mouse Y") * lookSensitivity;
            transform.Rotate(Vector3.up * mouseX);
            pitch = Mathf.Clamp(pitch - mouseY, -maxPitch, maxPitch);
            cameraPivot.localRotation = Quaternion.Euler(pitch, 0f, 0f);

            Vector2 input = new Vector2(Input.GetAxisRaw("Horizontal"), Input.GetAxisRaw("Vertical"));
            input = Vector2.ClampMagnitude(input, 1f);
            Vector3 motion = (transform.right * input.x + transform.forward * input.y) * moveSpeed;

            if (character.isGrounded && verticalSpeed < 0f) verticalSpeed = -2f;
            verticalSpeed -= gravity * Time.deltaTime;
            motion.y = verticalSpeed;
            character.Move(motion * Time.deltaTime);
        }

        public void SetMoveInput(Vector2 input)
        {
            // UI/mobile joystick integration point for the next migration phase.
        }

        public void SetLookInput(Vector2 delta)
        {
            // UI/mobile touch-look integration point for the next migration phase.
        }
    }
}
