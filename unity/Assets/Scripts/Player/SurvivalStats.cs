using UnityEngine;

namespace WildlandSurvival.Player
{
 public sealed class SurvivalStats : MonoBehaviour
 {
  [SerializeField,Range(0,100)] float health=100,hunger=100,thirst=100;
  public float Health=>health;
  public float Hunger=>hunger;
  public float Thirst=>thirst;

  void Update()
  {
   float elapsed=Time.deltaTime/60f;
   hunger=Mathf.Max(0,hunger-.8f*elapsed);
   thirst=Mathf.Max(0,thirst-1.25f*elapsed);
   if(hunger<=0 || thirst<=0) health=Mathf.Max(0,health-2*Time.deltaTime);
  }

  public void RestoreFood(float amount){hunger=Mathf.Clamp(hunger+amount,0,100);}
  public void RestoreWater(float amount){thirst=Mathf.Clamp(thirst+amount,0,100);}
  public void Damage(float amount){health=Mathf.Max(0,health-Mathf.Max(0,amount));}
  public void Heal(float amount){health=Mathf.Clamp(health+amount,0,100);}

  public void RestoreSnapshot(float savedHealth,float savedHunger,float savedThirst)
  {
   health=Mathf.Clamp(savedHealth,0,100);
   hunger=Mathf.Clamp(savedHunger,0,100);
   thirst=Mathf.Clamp(savedThirst,0,100);
  }
 }
}