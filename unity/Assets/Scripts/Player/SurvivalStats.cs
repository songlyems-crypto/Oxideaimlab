using UnityEngine;
namespace WildlandSurvival.Player {
 public sealed class SurvivalStats : MonoBehaviour {
  [SerializeField,Range(1,100)] float health=100,hunger=100,thirst=100;
  public float Health=>health; public float Hunger=>hunger; public float Thirst=>thirst;
  void Update(){float d=Time.deltaTime/60f; hunger=Mathf.Max(0,hunger-.8f*d); thirst=Mathf.Max(0,thirst-1.25f*d); if(hunger<=0||thirst<=0) health=Mathf.Max(0,health-2*Time.deltaTime);}
  public void RestoreFood(float n){hunger=Mathf.Clamp(hunger+n,0,100);} public void RestoreWater(float n){thirst=Mathf.Clamp(thirst+n,0,100);}
  public void Damage(float n){health=Mathf.Max(0,health-n);} public void Heal(float n){health=Mathf.Clamp(health+n,0,100);}
 }
}