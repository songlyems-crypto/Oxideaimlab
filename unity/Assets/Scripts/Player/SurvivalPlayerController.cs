using UnityEngine;

namespace WildlandSurvival.Player
{
    [RequireComponent(typeof(CharacterController))]
    public sealed class SurvivalPlayerController : MonoBehaviour
    {
        [SerializeField] Transform cameraPivot;
        [SerializeField, Min(0)] float moveSpeed = 4.5f;
        [SerializeField, Min(0)] float lookSensitivity = .12f;
        [SerializeField, Min(0)] float gravity = 20f;
        [SerializeField, Range(0, 89)] float maxPitch = 80f;
        [SerializeField, Min(0)] float jumpHeight = 1.1f;
        [Header("Mobile touch zones")]
        [SerializeField, Range(.1f, .4f)] float movementOriginX = .16f;
        [SerializeField, Range(.1f, .4f)] float movementOriginY = .20f;
        [SerializeField, Range(.05f, .3f)] float movementRadius = .13f;
        [SerializeField, Range(.1f, .5f)] float lookUiExclusionHeight = .25f;
        [SerializeField, Range(.5f, 1f)] float lookUiExclusionStartX = .70f;

        CharacterController character;
        float verticalSpeed;
        float pitch;
        Vector2 moveInput;
        Vector2 lookInput;
        bool jumpRequested;

        void Awake()
        {
            character = GetComponent<CharacterController>();
            if (!cameraPivot && Camera.main) cameraPivot = Camera.main.transform;
        }

        void Update()
        {
            if (!cameraPivot) return;

#if ENABLE_LEGACY_INPUT_MANAGER
            Vector2 keyboard = new Vector2(Input.GetAxisRaw("Horizontal"), Input.GetAxisRaw("Vertical"));
            if (keyboard.sqrMagnitude > moveInput.sqrMagnitude) moveInput = keyboard;
            if (Input.GetKeyDown(KeyCode.Space)) jumpRequested = true;
            if (Input.GetMouseButton(1))
                lookInput += new Vector2(Input.GetAxis("Mouse X") * 3f, -Input.GetAxis("Mouse Y") * 3f);
#endif

            for (int i = 0; i < Input.touchCount; i++)
            {
                Touch touch = Input.GetTouch(i);
                Vector2 position = touch.position;
                bool inMovementZone = position.x < Screen.width * .45f &&
                                      position.y < Screen.height * .78f;

                if (inMovementZone)
                {
                    Vector2 origin = new Vector2(Screen.width * movementOriginX,
                                                 Screen.height * movementOriginY);
                    Vector2 delta = (position - origin) / (Screen.height * movementRadius);
                    moveInput = Vector2.ClampMagnitude(delta, 1f);
                }
                else if (position.x >= Screen.width * .45f &&
                         position.y >= Screen.height * lookUiExclusionHeight &&
                         !(position.x >= Screen.width * lookUiExclusionStartX &&
                           position.y <= Screen.height * lookUiExclusionHeight))
                {
                    if (touch.phase == TouchPhase.Moved)
                        lookInput += new Vector2(touch.deltaPosition.x, -touch.deltaPosition.y) * lookSensitivity;
                }
            }

            transform.Rotate(Vector3.up * lookInput.x);
            pitch = Mathf.Clamp(pitch + lookInput.y, -maxPitch, maxPitch);
            cameraPivot.localRotation = Quaternion.Euler(pitch, 0f, 0f);
            lookInput = Vector2.zero;

            Vector2 input = Vector2.ClampMagnitude(moveInput, 1f);
            Vector3 motion = (transform.right * input.x + transform.forward * input.y) * moveSpeed;

            if (character.isGrounded)
            {
                if (verticalSpeed < 0f) verticalSpeed = -2f;
                if (jumpRequested) verticalSpeed = Mathf.Sqrt(jumpHeight * 2f * gravity);
            }

            verticalSpeed -= gravity * Time.deltaTime;
            motion.y = verticalSpeed;
            character.Move(motion * Time.deltaTime);

            moveInput = Vector2.zero;
            jumpRequested = false;
        }

        public void SetMoveInput(Vector2 input) => moveInput = Vector2.ClampMagnitude(input, 1f);
        public void SetLookInput(Vector2 delta) => lookInput += delta * lookSensitivity;
        public void Jump() => jumpRequested = true;
    }
}
