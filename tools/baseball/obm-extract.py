# 把 Driveline OpenBiomechanics 的關節中心座標（CC BY-NC-SA 4.0）取樣成 30fps、轉成遊戲角色空間（+Z 面向、+Y 上、+X 角色左手）
import zipfile, csv, io, json, sys, math
SRC=sys.argv[3] if len(sys.argv)>3 else './'  # 放 pitching_landmarks.zip、hitting_landmarks.zip 的資料夾（從 GitHub Releases dataset-v1 下載）
def load(zipname, key, want):
    z=zipfile.ZipFile(SRC+zipname); f=io.TextIOWrapper(z.open('landmarks.csv')); r=csv.reader(f); h=next(r)
    idx={c:i for i,c in enumerate(h)}; rows=[]
    for row in r:
        if row[0]==want: rows.append(row)
        elif rows: break
    return h, idx, rows
def resample(h, idx, rows, joints, conv, t0, t1, fps=30):
    T=[float(r[idx['time']]) for r in rows]
    out=[]; t=t0
    while t<=t1+1e-9:
        # 最近兩格線性內插
        i=max(0,min(len(T)-2, next((k for k in range(len(T)-1) if T[k+1]>=t), len(T)-2)))
        a=(t-T[i])/max(1e-9,T[i+1]-T[i]); a=max(0,min(1,a))
        fr={}
        for j in joints:
            p=[ (1-a)*float(rows[i][idx[j+'_'+c]] or 'nan') + a*float(rows[i+1][idx[j+'_'+c]] or 'nan') for c in 'xyz']
            fr[j]=conv(p)
        out.append(fr); t+=1/fps
    return out
mode=sys.argv[1]; trial=sys.argv[2]
if mode=='pitch':
    J=['rear_ankle_jc','rear_knee_jc','rear_hip','lead_ankle_jc','lead_knee_jc','lead_hip','shoulder_jc','elbow_jc','wrist_jc','hand_jc','glove_shoulder_jc','glove_elbow_jc','glove_wrist_jc','glove_hand_jc','thorax_ap','thorax_dist','thorax_prox']
    h,idx,rows=load('pitching_landmarks.zip','session_pitch',trial)
    ev={k:float(rows[0][idx[k]]) for k in ['pkh_time','fp_10_time','fp_100_time','MER_time','BR_time','MIR_time']}
    conv=lambda p:[p[1],p[2],p[0]]   # 角色 X=實驗室 y（一壘方向＝投手左手）、Y=z、Z=x（往本壘）
    t0=max(float(rows[0][idx['time']]), ev['pkh_time']-1.0); t1=min(float(rows[-1][idx['time']]), ev['BR_time']+0.6)
else:
    J=['rajc','rkjc','right_hip','lajc','lkjc','left_hip','rsjc','rejc','rwjc','rhjc','lsjc','lejc','lwjc','lhjc','thorax_ap','thorax_dist','thorax_prox','blast_hand','sweet_spot']
    h,idx,rows=load('hitting_landmarks.zip','session_swing',trial)
    ev={'contact_time':float(rows[0][idx['contact_time']]),'fp_10_time':float(rows[0][idx['fp_10_time']] or 0),'fp_100_time':float(rows[0][idx['fp_100_time']] or 0)}
    conv=lambda p:[p[0],p[2],-p[1]]  # 角色 X=實驗室 x（往投手）、Y=z、Z=-y（面向本壘板）
    t0=max(float(rows[0][idx['time']]), ev['contact_time']-1.3); t1=min(float(rows[-1][idx['time']]), ev['contact_time']+0.6)
fr=resample(h,idx,rows,J,conv,t0,t1)
# 原點：第一格兩腳踝中點的水平位置；地面＝全程腳踝最低點再減 0.08
a,b=(('rear_ankle_jc','lead_ankle_jc') if mode=='pitch' else ('rajc','lajc'))
ox=(fr[0][a][0]+fr[0][b][0])/2; oz=(fr[0][a][2]+fr[0][b][2])/2
if mode=='pitch': ox=fr[0][a][0]; oz=fr[0][a][2]   # 投手：以軸心腳（投手板）為原點
gy=min(min(f[a][1],f[b][1]) for f in fr)-0.087
for f in fr:
    for j in f: f[j]=[round(f[j][0]-ox,4), round(f[j][1]-gy,4), round(f[j][2]-oz,4)]
evn={k:round((v-t0)/(t1-t0),4) for k,v in ev.items()}

print(json.dumps({'trial':trial,'fps':30,'dur':round(t1-t0,3),'events':evn,'frames':fr}))
