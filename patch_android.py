import os
p='android/app/src/main/AndroidManifest.xml';s=open(p).read()
perms=''.join('<uses-permission android:name="android.permission.%s"/>'%x for x in['FOREGROUND_SERVICE','FOREGROUND_SERVICE_MEDIA_PLAYBACK','WAKE_LOCK','POST_NOTIFICATIONS','VIBRATE','USE_EXACT_ALARM'])
svc='<receiver android:name="io.capawesome.capacitorjs.plugins.foregroundservice.NotificationActionBroadcastReceiver" /><service android:name="io.capawesome.capacitorjs.plugins.foregroundservice.AndroidForegroundService" android:foregroundServiceType="mediaPlayback" />'
s=s.replace('</application>',svc+'</application>').replace('</manifest>',perms+'</manifest>')
open(p,'w').write(s)
d='android/app/src/main/res/drawable';os.makedirs(d,exist_ok=True)
open(d+'/ic_stat_kalm.xml','w').write('<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24"><path android:fillColor="#FFFFFFFF" android:pathData="M12,12m-8,0a8,8 0,1 1,16 0a8,8 0,1 1,-16 0"/></vector>')
print('patched')
import re
g='android/app/build.gradle';t=open(g).read();n=os.environ.get('GITHUB_RUN_NUMBER','1')
t=re.sub(r'versionCode\s+\d+','versionCode '+n,t);t=re.sub(r'versionName\s+"[^"]*"','versionName "1.0.'+n+'"',t);open(g,'w').write(t);print('version',n)
