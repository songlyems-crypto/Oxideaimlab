using UnityEngine;
namespace WildlandSurvival.Player {
 [RequireComponent(typeof(CharacterController))]
 public sealed class SurvivalPlayerController:MonoBehaviour {
  [SerializeField] Transform cameraPivot;[SerializeField,Min(0)] float moveSpeed=4.5f;[SerializeField,Min(0)] float lookSensitivity=.12f;[SerializeField,Min(0)] float gravity=20f;[SerializeField,Range(0,89)] float maxPitch=80f;[SerializeField] float jumpHeight=1.1f;
  CharacterController character;float verticalSpeed,pitch;Vector2 moveInput,lookInput;bool jumpRequested;
  void Awake(){character=GetComponent<CharacterController>();if(!cameraPivot&&Camera.main)cameraPivot=Camera.main.transform;}
  void Update(){
   if(!cameraPivot)return;
#if ENABLE_LEGACY_INPUT_MANAGER
   Vector2 keyboard=new Vector2(Input.GetAxisRaw("Horizontal"),Input.GetAxisRaw("Vertical"));if(keyboard.sqrMagnitude>moveInput.sqrMagnitude)moveInput=keyboard;
   if(Input.GetKeyDown(KeyCode.Space))jumpRequested=true;
   if(Input.GetMouseButton(1))lookInput+=new Vector2(Input.GetAxis("Mouse X")*3f,-Input.GetAxis("Mouse Y")*3f);
#endif
   for(int i=0;i<Input.touchCount;i++){Touch t=Input.GetTouch(i);if(t.position.x<Screen.width*.45f&&t.position.y<Screen.height*.78f){Vector2 origin=new Vector2(Screen.width*.16f,Screen.height*.20f);Vector2 v=(t.position-origin)/(Screen.height*.13f);moveInput=Vector2.ClampMagnitude(v,1f);}else if(t.position.x>=Screen.width*.45f&&t.phase==TouchPhase.Moved)lookInput+=new Vector2(t.deltaPosition.x,-t.deltaPosition.y)*lookSensitivity;}
   transform.Rotate(Vector3.up*lookInput.x);pitch=Mathf.Clamp(pitch+lookInput.y,-maxPitch,maxPitch);cameraPivot.localRotation=Quaternion.Euler(pitch,0,0);lookInput=Vector2.zero;
   Vector2 input=Vector2.ClampMagnitude(moveInput,1);Vector3 motion=(transform.right*input.x+transform.forward*input.y)*moveSpeed;
   if(character.isGrounded){if(verticalSpeed<0)verticalSpeed=-2;if(jumpRequested)verticalSpeed=Mathf.Sqrt(jumpHeight*2*gravity);}
   verticalSpeed-=gravity*Time.deltaTime;motion.y=verticalSpeed;character.Move(motion*Time.deltaTime);moveInput=Vector2.zero;jumpRequested=false;
  }
  public void SetMoveInput(Vector2 input){moveInput=Vector2.ClampMagnitude(input,1);}public void SetLookInput(Vector2 delta){lookInput+=delta*lookSensitivity;}public void Jump(){jumpRequested=true;}
 }
}