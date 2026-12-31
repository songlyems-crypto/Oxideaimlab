using UnityEngine;
namespace WildlandSurvival.World {
 public sealed class ResourceNode : MonoBehaviour {
  public enum ResourceType { Wood,Stone,Fiber,Food }
  [SerializeField] ResourceType resourceType; [SerializeField,Min(1)] int remaining=5; [SerializeField] float respawnSeconds=90;
  Renderer[] renderers; Collider[] colliders; float respawnAt; public ResourceType Type=>resourceType;
  void Awake(){renderers=GetComponentsInChildren<Renderer>();colliders=GetComponentsInChildren<Collider>();}
  public int Gather(){if(remaining<=0)return 0;int n=Mathf.Min(1,remaining);remaining-=n;if(remaining==0){respawnAt=Time.time+respawnSeconds;SetActive(false);}return n;}
  void Update(){if(remaining==0&&Time.time>=respawnAt){remaining=5;SetActive(true);}}
  void SetActive(bool v){foreach(var r in renderers)r.enabled=v;foreach(var c in colliders)c.enabled=v;}
 }
}