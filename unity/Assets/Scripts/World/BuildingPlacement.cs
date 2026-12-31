using UnityEngine;
using WildlandSurvival.Player;
namespace WildlandSurvival.World {
 public sealed class BuildingPlacement:MonoBehaviour {
  [SerializeField] Camera viewCamera;[SerializeField] SurvivalInventory inventory;
  void Awake(){if(!viewCamera)viewCamera=Camera.main;if(!inventory)inventory=GetComponent<SurvivalInventory>();}
  public bool TryPlaceFoundation(){
   if(!viewCamera||!inventory)return false;
   if(!Physics.Raycast(viewCamera.transform.position,viewCamera.transform.forward,out RaycastHit hit,7f))return false;
   if(hit.normal.y<.75f||inventory.Count("wood")<12||inventory.Count("stone")<4)return false;
   if(!inventory.Consume("wood",12)||!inventory.Consume("stone",4))return false;
   var piece=GameObject.CreatePrimitive(PrimitiveType.Cube);piece.name="Player Foundation - prototype";
   piece.transform.position=new Vector3(Mathf.Round(hit.point.x),hit.point.y+.15f,Mathf.Round(hit.point.z));piece.transform.localScale=new Vector3(3,.3f,3);
   var shader=Shader.Find("Universal Render Pipeline/Lit");if(shader==null)shader=Shader.Find("Standard");
   piece.GetComponent<Renderer>().material=new Material(shader){color=new Color(.43f,.39f,.31f)};return true;
  }
 }
}