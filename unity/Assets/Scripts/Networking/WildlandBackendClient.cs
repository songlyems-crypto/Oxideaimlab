using System;
using System.Collections;
using UnityEngine;
using UnityEngine.Networking;

namespace WildlandSurvival.Networking
{
 [Serializable] public sealed class ServerInfo { public string id;public string name;public string category;public int multiplier;public int maxPlayers;public int players;public string map;public bool online; }
 [Serializable] public sealed class ServerListResponse { public ServerInfo[] servers; }
 [Serializable] public sealed class HealthResponse { public bool ok;public string service; }
 public sealed class WildlandBackendClient:MonoBehaviour
 {
  [SerializeField] string baseUrl="https://wildland-survival-server.onrender.com";
  [SerializeField,Min(3)] int timeoutSeconds=12;
  public string SessionToken { get; private set; }
  public event Action<bool,string> HealthChecked;
  public event Action<ServerInfo[]> ServersReceived;
  public event Action<long,string> RequestCompleted;
  public void SetSessionToken(string token){SessionToken=token??string.Empty;}
  public void CheckHealth(){StartCoroutine(Get("/health",null,(code,body)=>{bool ok=code>=200&&code<300;HealthChecked?.Invoke(ok,body);}));}
  public void RefreshServers(){StartCoroutine(Get("/servers",null,(code,body)=>{if(code<200||code>=300){RequestCompleted?.Invoke(code,body);return;}try{var parsed=JsonUtility.FromJson<ServerListResponse>(body);ServersReceived?.Invoke(parsed?.servers??Array.Empty<ServerInfo>());}catch(Exception e){RequestCompleted?.Invoke(0,e.Message);}}));}
  public void Login(string username,string password){Post("/auth/login",JsonUtility.ToJson(new Credentials{username=username,password=password}),null);}
  public void Register(string username,string password){Post("/auth/register",JsonUtility.ToJson(new Credentials{username=username,password=password}),null);}
  public void Save(string serverId,string dataJson){string payload="{\"serverId\":\""+EscapeJson(serverId)+"\",\"data\":"+dataJson+"}";Post("/game/save",payload,SessionToken);}
  public void Load(string serverId){string path="/game/load?serverId="+UnityWebRequest.EscapeURL(serverId);StartCoroutine(Get(path,SessionToken,(code,body)=>RequestCompleted?.Invoke(code,body)));}
  public void Logout(){Post("/auth/logout","{}",SessionToken);SessionToken=string.Empty;}
  void Post(string path,string json,string token){StartCoroutine(Send(path,json,token));}
  IEnumerator Get(string path,string token,Action<long,string> done){
   using(var req=UnityWebRequest.Get(baseUrl.TrimEnd('/')+path)){Configure(req,token);req.timeout=timeoutSeconds;yield return req.SendWebRequest();done?.Invoke(req.responseCode,req.downloadHandler?.text??req.error);}
  }
  IEnumerator Send(string path,string json,string token){
   using(var req=new UnityWebRequest(baseUrl.TrimEnd('/')+path,"POST")){
    byte[] body=System.Text.Encoding.UTF8.GetBytes(json);req.uploadHandler=new UploadHandlerRaw(body);req.downloadHandler=new DownloadHandlerBuffer();req.SetRequestHeader("Content-Type","application/json");Configure(req,token);req.timeout=timeoutSeconds;yield return req.SendWebRequest();RequestCompleted?.Invoke(req.responseCode,req.downloadHandler?.text??req.error);
    if((path=="/auth/login"||path=="/auth/register")&&req.responseCode>=200&&req.responseCode<300){try{var auth=JsonUtility.FromJson<AuthResponse>(req.downloadHandler.text);if(auth!=null&&!string.IsNullOrEmpty(auth.token))SessionToken=auth.token;}catch(Exception e){Debug.LogWarning("Auth response parse failed: "+e.Message);}}
   }
  }
  static string EscapeJson(string value){var b=new System.Text.StringBuilder();foreach(char c in value??string.Empty){switch(c){case '\\':b.Append("\\\\");break;case '"':b.Append("\\\"");break;case '\n':b.Append("\\n");break;case '\r':b.Append("\\r");break;case '\t':b.Append("\\t");break;default:if(c<32)b.Append("\\u").Append(((int)c).ToString("x4"));else b.Append(c);break;}}return b.ToString();}
  static void Configure(UnityWebRequest req,string token){if(!string.IsNullOrEmpty(token))req.SetRequestHeader("Authorization","Bearer "+token);req.SetRequestHeader("Cache-Control","no-cache");}
  [Serializable] sealed class Credentials{public string username;public string password;}
  [Serializable] sealed class AuthResponse{public string token;public string playerKey;public string username;}
 }
}