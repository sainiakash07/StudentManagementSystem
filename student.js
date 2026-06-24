const html = htm.bind(React.createElement);
const { useState, useEffect, useRef, useCallback, useMemo } = React;

// BACKEND SIMULATION — StudentAPI
const StudentAPI = {
    KEY: 'studenthub_db',

    _wait(ms) { return new Promise(r => setTimeout(r, ms)); },

    init() {
        if (!localStorage.getItem(this.KEY)) {
            localStorage.setItem(this.KEY, JSON.stringify(SEED_DATA));
        }
    },

    async getAll()      { await this._wait(120); return JSON.parse(localStorage.getItem(this.KEY)) || []; },
    async getById(id)   { await this._wait(80);  return (await this.getAll()).find(s => s.id === id) || null; },

    async create(data) {
        await this._wait(180);
        const list = await this.getAll();
        if (list.some(s => s.email.toLowerCase() === data.email.toLowerCase())) {
            throw new Error('DUPE_EMAIL');
        }
        const record = {
            ...data,
            id: 'STU-' + (1000 + Math.floor(Math.random() * 9000)),
            enrolledDate: new Date().toISOString().split('T')[0],
            ts: Date.now()
        };
        list.push(record);
        localStorage.setItem(this.KEY, JSON.stringify(list));
        return record;
    },

    async update(id, data) {
        await this._wait(160);
        const list = await this.getAll();
        const idx = list.findIndex(s => s.id === id);
        if (idx === -1) throw new Error('NOT_FOUND');
        if (data.email && list.some(s => s.id !== id && s.email.toLowerCase() === data.email.toLowerCase())) {
            throw new Error('DUPE_EMAIL');
        }
        list[idx] = { ...list[idx], ...data };
        localStorage.setItem(this.KEY, JSON.stringify(list));
        return list[idx];
    },

    async remove(id) {
        await this._wait(140);
        const list = (await this.getAll()).filter(s => s.id !== id);
        localStorage.setItem(this.KEY, JSON.stringify(list));
    },

    async reset() {
        await this._wait(100);
        localStorage.setItem(this.KEY, JSON.stringify(SEED_DATA));
    }
};

// SEED DATA — 8 realistic student records
const SEED_DATA = [
    { id:'STU-1001', name:'Arshi',         email:'arshi233@university.edu',    phone:'8856653545', course:'Computer Science',        year:3, gpa:4.97, status:'active',   enrolledDate:'2022-09-01', ts:Date.now()-864e5*365 },
];

// CONSTANTS
const COURSES  = ['Computer Science','Electrical Engineering','Mechanical Engineering','Business Administration','Psychology','Biology','Mathematics','Design'];
const YEARS    = [1,2,3,4];
const STATUSES = [{v:'active',l:'Active'},{v:'inactive',l:'Inactive'},{v:'on-leave',l:'On Leave'}];
const AV_COLORS= ['#00ffa3','#ff3366','#3b82f6','#ffaa00','#a855f7','#ec4899','#14b8a6','#f97316','#6366f1','#84cc16'];

// UTILITIES
const initials = n => n.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
function avColor(name) {
    let h=0; for(let i=0;i<name.length;i++) h=name.charCodeAt(i)+((h<<5)-h);
    return AV_COLORS[Math.abs(h)%AV_COLORS.length];
}
const gpaClr = g => g>=3.7?'#00ffa3':g>=3?'#3b82f6':g>=2.5?'#ffaa00':'#ff3366';
const fmtDate = d => d ? new Date(d+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) : '—';
const isEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

// TOAST CONTAINER
function Toasts({items, onRemove}) {
    return html`
        <div style=${{position:'fixed',top:'1rem',right:'1rem',zIndex:200,display:'flex',flexDirection:'column',gap:'.5rem',maxWidth:'360px'}}>
            ${items.map(t => html`
                <div key=${t.id} class=${t.out?'toast-out':'toast-in'}
                    style=${{background:'var(--card)',border:'1px solid var(--border)',borderRadius:'12px',padding:'.8rem 1rem',display:'flex',alignItems:'center',gap:'.7rem',boxShadow:'0 8px 36px rgba(0,0,0,.45)'}}>
                    <div style=${{width:'30px',height:'30px',borderRadius:'8px',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,
                        background:t.type==='success'?'var(--accent-glow)':t.type==='error'?'var(--danger-dim)':'var(--warning-dim)',
                        color:t.type==='success'?'var(--accent)':t.type==='error'?'var(--danger)':'var(--warning)',fontSize:'.8rem'}}>
                        <i class=${t.type==='success'?'fa-solid fa-check':t.type==='error'?'fa-solid fa-xmark':'fa-solid fa-exclamation'}></i>
                    </div>
                    <div style=${{flex:1}}>
                        <div style=${{fontWeight:600,fontSize:'.84rem'}}>${t.title}</div>
                        ${t.msg && html`<div style=${{color:'var(--text-sec)',fontSize:'.72rem',marginTop:'1px'}}>${t.msg}</div>`}
                    </div>
                    <button onClick=${()=>onRemove(t.id)} style=${{background:'none',border:'none',color:'var(--text-muted)',cursor:'pointer',padding:'4px'}}><i class="fa-solid fa-xmark" style=${{fontSize:'.7rem'}}></i></button>
                </div>
            `)}
        </div>
    `;
}

// STATS ROW — 4 summary cards
function Stats({students}) {
    const total  = students.length;
    const active = students.filter(s=>s.status==='active').length;
    const avgGpa = total ? (students.reduce((s,x)=>s+(x.gpa||0),0)/total).toFixed(2) : '0.00';
    const cc = {}; students.forEach(s=>{cc[s.course]=(cc[s.course]||0)+1;});
    const top = Object.entries(cc).sort((a,b)=>b[1]-a[1])[0];

    const cards = [
        {label:'Total Students',val:total,   icon:'fa-solid fa-users',         clr:'var(--accent)',bg:'var(--accent-glow)'},
        {label:'Active',        val:active,  icon:'fa-solid fa-circle-check',  clr:'var(--accent)',bg:'var(--accent-glow)'},
        {label:'Average GPA',   val:avgGpa,  icon:'fa-solid fa-chart-line',    clr:'#3b82f6',      bg:'var(--info-dim)'},
        {label:'Top Course',    val:top?top[0]:'—', icon:'fa-solid fa-graduation-cap', clr:'#ffaa00', bg:'var(--warning-dim)', sm:true},
    ];

    return html`
        <div style=${{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))',gap:'.85rem'}}>
            ${cards.map((c,i)=>html`
                <div key=${i} class="stat-card" style=${{background:'var(--card)',border:'1px solid var(--border)',borderRadius:'14px',padding:'1.1rem 1.15rem',display:'flex',alignItems:'center',gap:'.85rem'}}>
                    <div style=${{width:'44px',height:'44px',borderRadius:'11px',background:c.bg,color:c.clr,display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1rem',flexShrink:0}}>
                        <i class=${c.icon}></i>
                    </div>
                    <div>
                        <div style=${{color:'var(--text-muted)',fontSize:'.68rem',fontWeight:600,textTransform:'uppercase',letterSpacing:'.06em'}}>${c.label}</div>
                        <div style=${{fontSize:c.sm?'.88rem':'1.4rem',fontWeight:700,marginTop:'1px',lineHeight:1.2,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',maxWidth:'140px'}}>${c.val}</div>
                    </div>
                </div>
            `)}
        </div>
    `;
}

// FORM MODAL — Add / Edit student

function FormModal({open, student, students, onClose, onSave}) {
    const editing = !!student;
    const [f, setF] = useState({name:'',email:'',phone:'',course:'',year:'',gpa:'',status:'active'});
    const [err, setErr] = useState({});
    const [busy, setBusy] = useState(false);

    useEffect(()=>{
        if(!open) return;
        if(student) setF({name:student.name,email:student.email,phone:student.phone||'',course:student.course,year:String(student.year),gpa:String(student.gpa??''),status:student.status});
        else setF({name:'',email:'',phone:'',course:'',year:'',gpa:'',status:'active'});
        setErr({}); setBusy(false);
    },[open,student]);

    const set = (k,v) => { setF(p=>({...p,[k]:v})); if(err[k]) setErr(p=>{const n={...p};delete n[k];return n;}); };

    const validate = () => {
        const e = {};
        if(!f.name.trim()||f.name.trim().length<2) e.name='Name must be at least 2 characters';
        if(!f.email.trim()) e.email='Email is required';
        else if(!isEmail(f.email)) e.email='Invalid email format';
        if(!f.course) e.course='Select a course';
        if(!f.year) e.year='Select a year';
        if(f.gpa!==''&&(isNaN(f.gpa)||+f.gpa<0||+f.gpa>5)) e.gpa='GPA must be 0 – 5.0';
        setErr(e); return !Object.keys(e).length;
    };

    const submit = async () => {
        if(!validate()) return;
        setBusy(true);
        try {
            const d = {name:f.name.trim(),email:f.email.trim(),phone:f.phone.trim(),course:f.course,year:+f.year,gpa:f.gpa?+f.gpa:null,status:f.status};
            if(editing) await StudentAPI.update(student.id,d);
            else await StudentAPI.create(d);
            onSave(editing?'updated':'added', f.name.trim());
        } catch(e) {
            if(e.message==='DUPE_EMAIL') setErr(p=>({...p,email:'This email is already registered'}));
        }
        setBusy(false);
    };

    const inp = {width:'100%',padding:'.58rem .8rem',borderRadius:'9px',fontSize:'.84rem'};
    const lbl = (t,req) => html`<label style=${{display:'block',fontSize:'.78rem',fontWeight:600,color:'var(--text-sec)',marginBottom:'.3rem'}}>${t}${req?html`<span style=${{color:'var(--danger)'}}> *</span>`:null}</label>`;
    const errBox = k => err[k] ? html`<div class="ferr"><i class="fa-solid fa-circle-exclamation" style=${{fontSize:'.62rem'}}></i> ${err[k]}</div>` : null;

    return html`
        <div class=${'modal-bg'+(open?' open':'')} onClick=${onClose}>
            <div class="modal-box" onClick=${e=>e.stopPropagation()} style=${{background:'var(--card)',border:'1px solid var(--border)',borderRadius:'18px',padding:'1.75rem',width:'100%',maxWidth:'540px'}}>
                <div style=${{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'1.35rem'}}>
                    <h2 style=${{fontSize:'1.25rem',fontWeight:700}}>${editing?'Edit Student':'Add New Student'}</h2>
                    <button onClick=${onClose} style=${{background:'none',border:'none',color:'var(--text-muted)',cursor:'pointer',width:'34px',height:'34px',borderRadius:'9px',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'.95rem',transition:'background .2s'}} onMouseEnter=${e=>e.currentTarget.style.background='var(--bg)'} onMouseLeave=${e=>e.currentTarget.style.background='none'}><i class="fa-solid fa-xmark"></i></button>
                </div>
                <div class="fgrid">
                    <div class="fspan">${lbl('Full Name',true)}<input class="ifield" style=${inp} placeholder="e.g. John Smith" value=${f.name} onChange=${e=>set('name',e.target.value)} />${errBox('name')}</div>
                    <div>${lbl('Email',true)}<input class="ifield" style=${inp} type="email" placeholder="student@university.edu" value=${f.email} onChange=${e=>set('email',e.target.value)} />${errBox('email')}</div>
                    <div>${lbl('Phone',false)}<input class="ifield" style=${inp} type="tel" placeholder="(555) 000-0000" value=${f.phone} onChange=${e=>set('phone',e.target.value)} />${errBox('phone')}</div>
                    <div>${lbl('Course',true)}<select class="sfield" style=${{...inp,paddingRight:'2rem'}} value=${f.course} onChange=${e=>set('course',e.target.value)}><option value="">Select course</option>${COURSES.map(c=>html`<option key=${c} value=${c}>${c}</option>`)}</select>${errBox('course')}</div>
                    <div>${lbl('Year',true)}<select class="sfield" style=${{...inp,paddingRight:'2rem'}} value=${f.year} onChange=${e=>set('year',e.target.value)}><option value="">Select year</option>${YEARS.map(y=>html`<option key=${y} value=${y}>Year ${y}</option>`)}</select>${errBox('year')}</div>
                    <div>${lbl('GPA',false)}<input class="ifield" style=${inp} type="number" step="0.01" min="0" max="5" placeholder="0.00 – 5.00" value=${f.gpa} onChange=${e=>set('gpa',e.target.value)} />${errBox('gpa')}</div>
                    <div>${lbl('Status',false)}<select class="sfield" style=${{...inp,paddingRight:'2rem'}} value=${f.status} onChange=${e=>set('status',e.target.value)}>${STATUSES.map(s=>html`<option key=${s.v} value=${s.v}>${s.l}</option>`)}</select></div>
                </div>
                <div style=${{display:'flex',gap:'.7rem',justifyContent:'flex-end',marginTop:'1.5rem',paddingTop:'1.1rem',borderTop:'1px solid var(--border)'}}>
                    <button class="btn-ghost" style=${{padding:'.58rem 1.15rem',borderRadius:'9px',fontSize:'.84rem'}} onClick=${onClose}>Cancel</button>
                    <button class="btn-accent" style=${{padding:'.58rem 1.4rem',borderRadius:'9px',fontSize:'.84rem',opacity:busy?.7:1}} onClick=${submit} disabled=${busy}>
                        ${busy?html`<i class="fa-solid fa-spinner fa-spin" style=${{marginRight:'5px'}}></i>`:null}${editing?'Update Student':'Add Student'}
                    </button>
                </div>
            </div>
        </div>
    `;
}

//form delmodal
function DelModal({open, student, onClose, onOk}) {
    const [busy, setBusy] = useState(false);
    useEffect(()=>{ if(open) setBusy(false); },[open]);
    const go = async () => { setBusy(true); await StudentAPI.remove(student.id); onOk(student.name); setBusy(false); };
    return html`
        <div class=${'modal-bg'+(open?' open':'')} onClick=${onClose}>
            <div class="modal-box" onClick=${e=>e.stopPropagation()} style=${{background:'var(--card)',border:'1px solid var(--border)',borderRadius:'18px',padding:'2rem',width:'100%',maxWidth:'400px',textAlign:'center'}}>
                <div style=${{width:'52px',height:'52px',borderRadius:'14px',background:'var(--danger-dim)',color:'var(--danger)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.2rem',margin:'0 auto .9rem'}}><i class="fa-solid fa-trash-can"></i></div>
                <h2 style=${{fontSize:'1.15rem',fontWeight:700,marginBottom:'.4rem'}}>Delete Student</h2>
                <p style=${{color:'var(--text-sec)',fontSize:'.84rem',lineHeight:1.6}}>Are you sure you want to delete <strong style=${{color:'var(--text)'}}>${student?student.name:''}</strong>? This cannot be undone.</p>
                <div style=${{display:'flex',gap:'.7rem',justifyContent:'center',marginTop:'1.4rem'}}>
                    <button class="btn-ghost" style=${{padding:'.58rem 1.15rem',borderRadius:'9px',fontSize:'.84rem'}} onClick=${onClose}>Cancel</button>
                    <button class="btn-red" style=${{padding:'.58rem 1.4rem',borderRadius:'9px',fontSize:'.84rem',opacity:busy?.7:1}} onClick=${go} disabled=${busy}>
                        ${busy?html`<i class="fa-solid fa-spinner fa-spin" style=${{marginRight:'5px'}}></i>`:null}Delete
                    </button>
                </div>
            </div>
        </div>
    `;1
}

// DETAIL MODAL — View student profile
function DetailModal({open, student, onClose, onEdit, onDel}) {
    if(!student) return null;
    const ac = avColor(student.name), gc = gpaClr(student.gpa||0), gp = (student.gpa||0)/4*100;
    const sm = {active:{c:'badge-active',l:'Active'},inactive:{c:'badge-inactive',l:'Inactive'},'on-leave':{c:'badge-leave',l:'On Leave'}};
    const st = sm[student.status]||sm.active;
    const rows = [
        {i:'fa-solid fa-envelope',l:'Email',v:student.email},
        {i:'fa-solid fa-phone',l:'Phone',v:student.phone||'—'},
        {i:'fa-solid fa-book',l:'Course',v:student.course},
        {i:'fa-solid fa-calendar',l:'Year',v:'Year '+student.year},
        {i:'fa-solid fa-calendar-check',l:'Enrolled',v:fmtDate(student.enrolledDate)},
    ];
    return html`
        <div class=${'modal-bg'+(open?' open':'')} onClick=${onClose}>
            <div class="modal-box" onClick=${e=>e.stopPropagation()} style=${{background:'var(--card)',border:'1px solid var(--border)',borderRadius:'18px',padding:'1.75rem',width:'100%',maxWidth:'460px'}}>
                <div style=${{textAlign:'center',marginBottom:'1.4rem'}}>
                    <div class="avatar" style=${{width:'68px',height:'68px',borderRadius:'16px',background:ac+'1a',color:ac,fontSize:'1.4rem',margin:'0 auto .65rem'}}>${initials(student.name)}</div>
                    <h2 style=${{fontSize:'1.25rem',fontWeight:700}}>${student.name}</h2>
                    <div style=${{color:'var(--text-muted)',fontSize:'.76rem',fontFamily:'JetBrains Mono,monospace',marginTop:'.2rem'}}>${student.id}</div>
                    <div style=${{marginTop:'.45rem'}}><span class=${'badge '+st.c}><span class="bdot"></span>${st.l}</span></div>
                </div>
                <div style=${{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'.7rem',marginBottom:'1.2rem'}}>
                    ${rows.map((r,i)=>html`
                        <div key=${i} style=${{background:'var(--bg)',borderRadius:'11px',padding:'.8rem'}}>
                            <div style=${{display:'flex',alignItems:'center',gap:'.4rem',marginBottom:'.3rem'}}>
                                <i class=${r.i} style=${{color:'var(--text-muted)',fontSize:'.65rem',width:'13px',textAlign:'center'}}></i>
                                <span style=${{color:'var(--text-muted)',fontSize:'.66rem',fontWeight:600,textTransform:'uppercase',letterSpacing:'.05em'}}>${r.l}</span>
                            </div>
                            <div style=${{fontSize:'.84rem',fontWeight:500,wordBreak:'break-all'}}>${r.v}</div>
                        </div>
                    `)}
                    <div style=${{background:'var(--bg)',borderRadius:'11px',padding:'.8rem',gridColumn:'span 2'}}>
                        <div style=${{display:'flex',alignItems:'center',gap:'.4rem',marginBottom:'.45rem'}}>
                            <i class="fa-solid fa-chart-line" style=${{color:'var(--text-muted)',fontSize:'.65rem',width:'13px',textAlign:'center'}}></i>
                            <span style=${{color:'var(--text-muted)',fontSize:'.66rem',fontWeight:600,textTransform:'uppercase',letterSpacing:'.05em'}}>GPA</span>
                            <span style=${{marginLeft:'auto',fontSize:'1.2rem',fontWeight:700,color:gc,fontFamily:'JetBrains Mono,monospace'}}>${student.gpa||'—'}</span>
                        </div>
                        <div class="gpa-track"><div class="gpa-fill" style=${{width:gp+'%',background:gc}}></div></div>
                    </div>
                </div>
                <div style=${{display:'flex',gap:'.65rem'}}>
                    <button class="btn-ghost" style=${{flex:1,padding:'.58rem',borderRadius:'9px',fontSize:'.84rem',display:'flex',alignItems:'center',justifyContent:'center',gap:'.45rem'}} onClick=${()=>{onClose();onEdit(student);}}><i class="fa-solid fa-pen" style=${{fontSize:'.72rem'}}></i>Edit</button>
                    <button class="btn-red" style=${{flex:1,padding:'.58rem',borderRadius:'9px',fontSize:'.84rem',display:'flex',alignItems:'center',justifyContent:'center',gap:'.45rem'}} onClick=${()=>{onClose();onDel(student);}}><i class="fa-solid fa-trash-can" style=${{fontSize:'.72rem'}}></i>Delete</button>
                </div>
            </div>
        </div>
    `;
}

// MAIN APP COMPONENT
function App() {
    const [students, setStudents] = useState([]);
    const [loading, setLoading]   = useState(true);
    const [q, setQ]               = useState('');
    const [fCourse, setFCourse]   = useState('');
    const [fStatus, setFStatus]   = useState('');
    const [sortKey, setSortKey]   = useState('name');
    const [sortDir, setSortDir]   = useState('asc');

    const [formOpen, setFormOpen] = useState(false);
    const [editStu, setEditStu]   = useState(null);
    const [delOpen, setDelOpen]   = useState(false);
    const [delStu, setDelStu]     = useState(null);
    const [detOpen, setDetOpen]   = useState(false);
    const [detStu, setDetStu]     = useState(null);
    const [toasts, setToasts]     = useState([]);

    const searchRef = useRef(null);

    const load = useCallback(async ()=>{ setLoading(true); setStudents(await StudentAPI.getAll()); setLoading(false); },[]);
    useEffect(()=>{ StudentAPI.init(); load(); },[]);

    useEffect(()=>{
        const h = e => {
            if((e.ctrlKey&&e.key==='k')||(e.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName))){ e.preventDefault(); searchRef.current&&searchRef.current.focus(); }
            if(e.key==='Escape'){ formOpen&&setFormOpen(false); delOpen&&setDelOpen(false); detOpen&&setDetOpen(false); }
        };
        window.addEventListener('keydown',h);
        return ()=>window.removeEventListener('keydown',h);
    },[formOpen,delOpen,detOpen]);

    const toast = useCallback((type,title,msg)=>{
        const id=Date.now()+Math.random();
        setToasts(p=>[...p,{id,type,title,msg}]);
        setTimeout(()=>{setToasts(p=>p.map(t=>t.id===id?{...t,out:true}:t));setTimeout(()=>setToasts(p=>p.filter(t=>t.id!==id)),300);},3500);
    },[]);
    const rmToast = useCallback(id=>{
        setToasts(p=>p.map(t=>t.id===id?{...t,out:true}:t));
        setTimeout(()=>setToasts(p=>p.filter(t=>t.id!==id)),300);
    },[]);

    const filtered = useMemo(()=>{
        let r = [...students];
        if(q.trim()){ const lq=q.toLowerCase().trim(); r=r.filter(s=>s.name.toLowerCase().includes(lq)||s.email.toLowerCase().includes(lq)||s.course.toLowerCase().includes(lq)||s.id.toLowerCase().includes(lq)); }
        if(fCourse) r=r.filter(s=>s.course===fCourse);
        if(fStatus) r=r.filter(s=>s.status===fStatus);
        r.sort((a,b)=>{
            let va=a[sortKey],vb=b[sortKey];
            if(sortKey==='gpa'){va=va||0;vb=vb||0;}
            if(typeof va==='string'){va=va.toLowerCase();vb=vb.toLowerCase();}
            if(va<vb) return sortDir==='asc'?-1:1;
            if(va>vb) return sortDir==='asc'?1:-1;
            return 0;
        });
        return r;
    },[students,q,fCourse,fStatus,sortKey,sortDir]);

    const openAdd   = ()=>{ setEditStu(null); setFormOpen(true); };
    const openEdit  = s =>{ setEditStu(s); setFormOpen(true); };
    const openDel   = s =>{ setDelStu(s); setDelOpen(true); };
    const openDet   = s =>{ setDetStu(s); setDetOpen(true); };

    const onFormSave = async (action, name)=>{
        setFormOpen(false); setEditStu(null); await load();
        toast('success','Student '+action, action==='updated'?name+' has been updated.':'New student has been added.');
    };
    const onDelOk = async name=>{ setDelOpen(false); setDelStu(null); await load(); toast('success','Student deleted',name+' has been removed.'); };
    const toggleSort = k=>{ if(sortKey===k) setSortDir(d=>d==='asc'?'desc':'asc'); else { setSortKey(k); setSortDir('asc'); } };

    const doReset = async ()=>{ await StudentAPI.reset(); await load(); setQ(''); setFCourse(''); setFStatus(''); toast('success','Data reset','Restored to default records.'); };

    const doExport = ()=>{
        if(!filtered.length) return;
        const h=['ID','Name','Email','Phone','Course','Year','GPA','Status','Enrolled'];
        const rows=filtered.map(s=>[s.id,s.name,s.email,s.phone||'',s.course,s.year,s.gpa||'',s.status,s.enrolledDate]);
        const csv=[h,...rows].map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\n');
        const blob=new Blob([csv],{type:'text/csv'}); const url=URL.createObjectURL(blob);
        const a=document.createElement('a'); a.href=url; a.download='students.csv'; a.click(); URL.revokeObjectURL(url);
        toast('success','Exported',filtered.length+' students exported.');
    };

    const sortIcon = k => sortKey!==k
        ? html`<i class="fa-solid fa-sort" style=${{fontSize:'.6rem',marginLeft:'3px',opacity:.3}}></i>`
        : html`<i class=${'fa-solid '+(sortDir==='asc'?'fa-sort-up':'fa-sort-down')} style=${{fontSize:'.6rem',marginLeft:'3px',color:'var(--accent)'}}></i>`;

    const badge = st => {
        const m={active:{c:'badge-active',l:'Active'},inactive:{c:'badge-inactive',l:'Inactive'},'on-leave':{c:'badge-leave',l:'On Leave'}};
        const s=m[st]||m.active;
        return html`<span class=${'badge '+s.c}><span class="bdot"></span>${s.l}</span>`;
    };

    return html`
        <div style=${{minHeight:'100vh',display:'flex',flexDirection:'column'}}>

            <!-- ========== HEADER ========== -->
            <header style=${{background:'rgba(6,6,17,.82)',backdropFilter:'blur(22px)',WebkitBackdropFilter:'blur(22px)',borderBottom:'1px solid var(--border)',position:'sticky',top:0,zIndex:50}}>
                <div style=${{maxWidth:'1280px',margin:'0 auto',padding:'.8rem 1.25rem',display:'flex',alignItems:'center',gap:'.85rem',flexWrap:'wrap'}}>
                    <div style=${{display:'flex',alignItems:'center',gap:'.55rem',marginRight:'auto'}}>
                        <div style=${{width:'34px',height:'34px',borderRadius:'9px',background:'linear-gradient(135deg,var(--accent),#00cc82)',display:'flex',alignItems:'center',justifyContent:'center',color:'#060611',fontSize:'.88rem',fontWeight:800}}>S</div>
                        <div>
                            <div style=${{fontWeight:700,fontSize:'.98rem',lineHeight:1.15}}>StudentHub</div>
                            <div style=${{fontSize:'.6rem',color:'var(--text-muted)',fontWeight:500}}>Management System</div>
                        </div>
                    </div>
                    <div style=${{position:'relative',flex:'0 1 300px',minWidth:'180px'}}>
                        <i class="fa-solid fa-magnifying-glass" style=${{position:'absolute',left:'11px',top:'50%',transform:'translateY(-50%)',color:'var(--text-muted)',fontSize:'.75rem'}}></i>
                        <input ref=${searchRef} class="ifield" placeholder="Search... (Ctrl+K)" value=${q} onChange=${e=>setQ(e.target.value)}
                            style=${{width:'100%',padding:'.45rem .7rem .45rem 2.1rem',borderRadius:'9px',fontSize:'.8rem'}} />
                        ${q && html`<button onClick=${()=>setQ('')} style=${{position:'absolute',right:'7px',top:'50%',transform:'translateY(-50%)',background:'var(--border)',border:'none',color:'var(--text-muted)',width:'18px',height:'18px',borderRadius:'5px',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'.55rem'}}><i class="fa-solid fa-xmark"></i></button>`}
                    </div>
                    <button class="btn-accent" onClick=${openAdd} style=${{padding:'.45rem 1rem',borderRadius:'9px',fontSize:'.8rem',display:'flex',alignItems:'center',gap:'.4rem',whiteSpace:'nowrap'}}>
                        <i class="fa-solid fa-plus" style=${{fontSize:'.68rem'}}></i>
                        <span class="hidden sm:inline">Add Student</span>
                    </button>
                </div>
            </header>

            <!-- ========== MAIN ========== -->
            <main style=${{flex:1,maxWidth:'1280px',width:'100%',margin:'0 auto',padding:'1.25rem'}}>

                <${Stats} students=${students} />

                <div style=${{display:'flex',alignItems:'center',gap:'.65rem',marginTop:'1.35rem',marginBottom:'.85rem',flexWrap:'wrap'}}>
                    <select class="sfield" value=${fCourse} onChange=${e=>setFCourse(e.target.value)} style=${{padding:'.38rem 1.8rem .38rem .6rem',borderRadius:'8px',fontSize:'.78rem',border:'1px solid var(--border)',color:'var(--text-sec)'}}>
                        <option value="">All Courses</option>
                        ${COURSES.map(c=>html`<option key=${c} value=${c}>${c}</option>`)}
                    </select>
                    <select class="sfield" value=${fStatus} onChange=${e=>setFStatus(e.target.value)} style=${{padding:'.38rem 1.8rem .38rem .6rem',borderRadius:'8px',fontSize:'.78rem',border:'1px solid var(--border)',color:'var(--text-sec)'}}>
                        <option value="">All Statuses</option>
                        ${STATUSES.map(s=>html`<option key=${s.v} value=${s.v}>${s.l}</option>`)}
                    </select>
                    <div style=${{marginLeft:'auto',display:'flex',gap:'.45rem',alignItems:'center'}}>
                        <span style=${{color:'var(--text-muted)',fontSize:'.72rem'}}>${filtered.length} student${filtered.length!==1?'s':''}</span>
                        <button onClick=${doExport} style=${{background:'none',border:'1px solid var(--border)',color:'var(--text-muted)',padding:'.35rem .6rem',borderRadius:'7px',cursor:'pointer',fontSize:'.72rem',display:'flex',alignItems:'center',gap:'.3rem',transition:'all .2s',fontFamily:'Space Grotesk,sans-serif'}} onMouseEnter=${e=>{e.currentTarget.style.borderColor='var(--border-light)';e.currentTarget.style.color='var(--text)';}} onMouseLeave=${e=>{e.currentTarget.style.borderColor='var(--border)';e.currentTarget.style.color='var(--text-muted)';}}><i class="fa-solid fa-download" style=${{fontSize:'.6rem'}}></i>Export</button>
                        <button onClick=${doReset} style=${{background:'none',border:'1px solid var(--border)',color:'var(--text-muted)',padding:'.35rem .6rem',borderRadius:'7px',cursor:'pointer',fontSize:'.72rem',display:'flex',alignItems:'center',gap:'.3rem',transition:'all .2s',fontFamily:'Space Grotesk,sans-serif'}} onMouseEnter=${e=>{e.currentTarget.style.borderColor='var(--danger)';e.currentTarget.style.color='var(--danger)';}} onMouseLeave=${e=>{e.currentTarget.style.borderColor='var(--border)';e.currentTarget.style.color='var(--text-muted)';}}><i class="fa-solid fa-rotate-left" style=${{fontSize:'.6rem'}}></i>Reset</button>
                    </div>
                </div>

                ${loading ? html`
                    <div style=${{textAlign:'center',padding:'4rem 2rem'}}>
                        <i class="fa-solid fa-spinner fa-spin" style=${{fontSize:'2rem',color:'var(--accent)',display:'block',marginBottom:'.8rem'}}></i>
                        <div style=${{color:'var(--text-muted)',fontSize:'.88rem'}}>Loading students...</div>
                    </div>
                ` : filtered.length===0 ? html`
                    <div style=${{textAlign:'center',padding:'3.5rem 2rem',background:'var(--card)',border:'1px solid var(--border)',borderRadius:'18px'}}>
                        <div style=${{fontSize:'3.5rem',color:'var(--text-muted)',opacity:.25,marginBottom:'.8rem'}}><i class="fa-solid fa-user-graduate"></i></div>
                        <h3 style=${{fontSize:'1.05rem',fontWeight:600,marginBottom:'.4rem'}}>${q||fCourse||fStatus?'No matching students':'No students yet'}</h3>
                        <p style=${{color:'var(--text-muted)',fontSize:'.84rem',maxWidth:'280px',margin:'0 auto 1.1rem',lineHeight:1.5}}>${q||fCourse||fStatus?'Try adjusting your search or filters.':'Get started by adding your first student.'}</p>
                        ${!q&&!fCourse&&!fStatus && html`<button class="btn-accent" onClick=${openAdd} style=${{padding:'.58rem 1.4rem',borderRadius:'9px',fontSize:'.84rem',display:'inline-flex',alignItems:'center',gap:'.45rem'}}><i class="fa-solid fa-plus" style=${{fontSize:'.72rem'}}></i>Add First Student</button>`}
                    </div>
                ` : html`
                    <div class="hidden md:block" style=${{background:'var(--card)',border:'1px solid var(--border)',borderRadius:'14px',overflow:'hidden'}}>
                        <div style=${{overflowX:'auto'}}>
                            <table style=${{width:'100%',borderCollapse:'collapse',minWidth:'680px'}}>
                                <thead>
                                    <tr style=${{borderBottom:'1px solid var(--border)'}}>
                                        ${[{k:'name',l:'Student'},{k:'course',l:'Course'},{k:'year',l:'Year'},{k:'gpa',l:'GPA'},{k:'status',l:'Status'}].map(c=>html`
                                            <th key=${c.k} onClick=${()=>toggleSort(c.k)} style=${{padding:'.8rem .9rem',textAlign:'left',fontSize:'.68rem',fontWeight:600,textTransform:'uppercase',letterSpacing:'.06em',color:'var(--text-muted)',cursor:'pointer',userSelect:'none',whiteSpace:'nowrap',transition:'color .2s'}} onMouseEnter=${e=>e.currentTarget.style.color='var(--text)'} onMouseLeave=${e=>e.currentTarget.style.color='var(--text-muted)'}>
                                                ${c.l} ${sortIcon(c.k)}
                                            </th>
                                        `)}
                                        <th style=${{padding:'.8rem .9rem',textAlign:'right',fontSize:'.68rem',fontWeight:600,textTransform:'uppercase',letterSpacing:'.06em',color:'var(--text-muted)'}}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${filtered.map((s,i)=>{
                                        const ac=avColor(s.name), gc=gpaClr(s.gpa||0);
                                        return html`
                                        <tr key=${s.id} class="trow fadein" style=${{borderBottom:i<filtered.length-1?'1px solid var(--border)':'none',animationDelay:(i*.025)+'s'}}>
                                            <td style=${{padding:'.65rem .9rem'}}>
                                                <div style=${{display:'flex',alignItems:'center',gap:'.7rem'}}>
                                                    <div class="avatar" style=${{width:'36px',height:'36px',borderRadius:'9px',background:ac+'1a',color:ac,fontSize:'.76rem'}}>${initials(s.name)}</div>
                                                    <div style=${{minWidth:0}}>
                                                        <div style=${{fontWeight:600,fontSize:'.84rem',cursor:'pointer',transition:'color .2s'}} onClick=${()=>openDet(s)} onMouseEnter=${e=>e.currentTarget.style.color='var(--accent)'} onMouseLeave=${e=>e.currentTarget.style.color='var(--text)'}>${s.name}</div>
                                                        <div style=${{color:'var(--text-muted)',fontSize:'.72rem',fontFamily:'JetBrains Mono,monospace',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',maxWidth:'200px'}}>${s.email}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td style=${{padding:'.65rem .9rem',fontSize:'.8rem',color:'var(--text-sec)'}}>${s.course}</td>
                                            <td style=${{padding:'.65rem .9rem',fontSize:'.8rem',color:'var(--text-sec)'}}>Year ${s.year}</td>
                                            <td style=${{padding:'.65rem .9rem'}}>
                                                <div style=${{display:'flex',alignItems:'center',gap:'.55rem'}}>
                                                    <span style=${{fontWeight:600,fontSize:'.84rem',color:gc,fontFamily:'JetBrains Mono,monospace',minWidth:'30px'}}>${s.gpa||'—'}</span>
                                                    <div class="gpa-track" style=${{width:'56px'}}><div class="gpa-fill" style=${{width:((s.gpa||0)/4*100)+'%',background:gc}}></div></div>
                                                </div>
                                            </td>
                                            <td style=${{padding:'.65rem .9rem'}}>${badge(s.status)}</td>
                                            <td style=${{padding:'.65rem .9rem',textAlign:'right'}}>
                                                <div style=${{display:'flex',gap:'.3rem',justifyContent:'flex-end'}}>
                                                    <button class="abtn abtn-v" onClick=${()=>openDet(s)} title="View" aria-label="View ${s.name}"><i class="fa-solid fa-eye"></i></button>
                                                    <button class="abtn abtn-e" onClick=${()=>openEdit(s)} title="Edit" aria-label="Edit ${s.name}"><i class="fa-solid fa-pen"></i></button>
                                                    <button class="abtn abtn-d" onClick=${()=>openDel(s)} title="Delete" aria-label="Delete ${s.name}"><i class="fa-solid fa-trash-can"></i></button>
                                                </div>
                                            </td>
                                        </tr>`;
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div class="md:hidden" style=${{display:'flex',flexDirection:'column',gap:'.65rem'}}>
                        ${filtered.map((s,i)=>{
                            const ac=avColor(s.name), gc=gpaClr(s.gpa||0);
                            return html`
                            <div key=${s.id} class="scard fadein" style=${{background:'var(--card)',border:'1px solid var(--border)',borderRadius:'14px',padding:'.9rem',animationDelay:(i*.04)+'s'}}>
                                <div style=${{display:'flex',alignItems:'center',gap:'.65rem',marginBottom:'.75rem'}}>
                                    <div class="avatar" style=${{width:'42px',height:'42px',borderRadius:'11px',background:ac+'1a',color:ac,fontSize:'.85rem'}}>${initials(s.name)}</div>
                                    <div style=${{flex:1,minWidth:0}}>
                                        <div style=${{fontWeight:600,fontSize:'.9rem',cursor:'pointer'}} onClick=${()=>openDet(s)}>${s.name}</div>
                                        <div style=${{color:'var(--text-muted)',fontSize:'.7rem',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>${s.email}</div>
                                    </div>
                                    ${badge(s.status)}
                                </div>
                                <div style=${{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'.4rem',marginBottom:'.75rem',fontSize:'.78rem'}}>
                                    <div><span style=${{color:'var(--text-muted)'}}>Course:</span> <span style=${{color:'var(--text-sec)'}}>${s.course}</span></div>
                                    <div><span style=${{color:'var(--text-muted)'}}>Year:</span> <span style=${{color:'var(--text-sec)'}}>Year ${s.year}</span></div>
                                    <div style=${{gridColumn:'span 2'}}>
                                        <span style=${{color:'var(--text-muted)'}}>GPA:</span>
                                        <span style=${{color:gc,fontWeight:600,fontFamily:'JetBrains Mono,monospace',marginLeft:'3px'}}>${s.gpa||'—'}</span>
                                        <div class="gpa-track" style=${{width:'100%',marginTop:'3px'}}><div class="gpa-fill" style=${{width:((s.gpa||0)/4*100)+'%',background:gc}}></div></div>
                                    </div>
                                </div>
                                <div style=${{display:'flex',gap:'.4rem',justifyContent:'flex-end'}}>
                                    <button class="abtn abtn-v" onClick=${()=>openDet(s)} aria-label="View"><i class="fa-solid fa-eye"></i></button>
                                    <button class="abtn abtn-e" onClick=${()=>openEdit(s)} aria-label="Edit"><i class="fa-solid fa-pen"></i></button>
                                    <button class="abtn abtn-d" onClick=${()=>openDel(s)} aria-label="Delete"><i class="fa-solid fa-trash-can"></i></button>
                                </div>
                            </div>`;
                        })}
                    </div>
                `}
            </main>

            <footer style=${{borderTop:'1px solid var(--border)',padding:'.9rem 1.25rem',textAlign:'center',color:'var(--text-muted)',fontSize:'.7rem'}}>
                StudentHub Management System — React + LocalStorage API — ${new Date().getFullYear()}
            </footer>

            <${FormModal} open=${formOpen} student=${editStu} students=${students} onClose=${()=>setFormOpen(false)} onSave=${onFormSave} />
            <${DelModal} open=${delOpen} student=${delStu} onClose=${()=>setDelOpen(false)} onOk=${onDelOk} />
            <${DetailModal} open=${detOpen} student=${detStu} onClose=${()=>setDetOpen(false)} onEdit=${openEdit} onDel=${openDel} />

            <${Toasts} items=${toasts} onRemove=${rmToast} />
        </div>
    `;
}

// MOUNT
ReactDOM.createRoot(document.getElementById('root')).render(html`<${App} />`);