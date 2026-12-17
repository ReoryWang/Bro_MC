package com.minebro.demo;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;

public class Game extends Activity {
 WebView web;
 ValueCallback<Uri[]> chooser;
 String pending;
 public void onCreate(Bundle state){
  super.onCreate(state);
  web=new WebView(this);
  setContentView(web);
  WebSettings s=web.getSettings();
  s.setJavaScriptEnabled(true);
  s.setDomStorageEnabled(true);
  s.setAllowFileAccess(false);
  s.setAllowContentAccess(false);
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
   public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest request){
    Uri u=request.getUrl();
    String path=u.getPath();
    if("minebro.invalid".equals(u.getHost())&&path!=null&&!path.contains("..")){
     String ext=path.substring(path.lastIndexOf('.')+1);
     String type=ext.equals("js")?"text/javascript":ext.equals("css")?"text/css":ext.equals("html")?"text/html":ext.equals("svg")?"image/svg+xml":"image/png";
     try{return new WebResourceResponse(type,"UTF-8",getAssets().open(path.substring(1)));}catch(IOException ignored){}
    }
    return new WebResourceResponse("text/plain","UTF-8",null);
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
   public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams params){
    if(chooser!=null)chooser.onReceiveValue(null);
    chooser=cb;
    startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),1);
    return true;
   }
  });
  web.addJavascriptInterface(new Object(){
   @JavascriptInterface public void exportSave(String text){
    runOnUiThread(()->{
     pending=text;
     startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json").putExtra(Intent.EXTRA_TITLE,"MINEBRO.json"),2);
    });
   }
  },"MinebroAndroid");
  web.loadUrl("https://minebro.invalid/index.html");
 }
 protected void onActivityResult(int code,int result,Intent data){
  super.onActivityResult(code,result,data);
  Uri uri=result==RESULT_OK&&data!=null?data.getData():null;
  if(code==1&&chooser!=null){chooser.onReceiveValue(uri==null?null:new Uri[]{uri});chooser=null;}
  if(code==2&&uri!=null&&pending!=null){
   try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
    out.write(pending.getBytes("UTF-8"));
   }catch(Exception e){Toast.makeText(this,"存档导出失败",Toast.LENGTH_LONG).show();}
   pending=null;
  }
 }
 public void onWindowFocusChanged(boolean focus){
  super.onWindowFocusChanged(focus);
  if(focus)getWindow().getDecorView().setSystemUiVisibility(5894);
 }
 protected void onPause(){web.evaluateJavascript("if(typeof suspend==='function')suspend()",null);web.onPause();super.onPause();}
 protected void onResume(){super.onResume();web.onResume();}
 public void onBackPressed(){
  web.evaluateJavascript("typeof mode==='undefined'||mode==='home'",v->{
   if("true".equals(v))finish();
   else web.evaluateJavascript("if(mode==='play')suspend();else if(mode==='paused')resume();else if(['facility','saves'].includes(mode))shelter();else if(['guide','choose','shelter','end'].includes(mode))home()",null);
  });
 }
}
