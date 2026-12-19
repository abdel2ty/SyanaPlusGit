'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { LuEye, LuEyeOff } from 'react-icons/lu';
import { Logo } from '@/components/ui';
import { db, values } from '@/lib/db';
const say = (m: string) => /invalid login|credentials/i.test(m) ? 'الإيميل أو الباسورد غلط، راجعهم وجرّب تاني.' : /fetch|network|failed/i.test(m) ? 'مفيش اتصال بالنت، جرّب تاني.' : 'مقدرناش ندخّلك دلوقتي، جرّب بعد شوية.';
export default function Login() {
  const lock = useRef(false), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [show, setShow] = useState(false);
  return <div className="auth"><aside className="auth-brand" aria-hidden="true"><Logo/><p>الأجهزة والطابور والحسابات كلها في مكان واحد.</p></aside>
    <div className="auth-card"><Logo/><h1>دخول الإدارة</h1>
    <form onSubmit={async e => { const v = values(e); if (lock.current) return; lock.current = true; setBusy(true); setErr('');
      const { error } = await db.auth.signInWithPassword({ email: v.email.trim(), password: v.password }).catch(x => ({ error: x as Error }));
      if (error) { setErr(say(String(error.message))); lock.current = false; setBusy(false); } else location.href = '/admin'; }}>
      <label>الإيميل<input name="email" type="email" dir="ltr" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus required aria-invalid={!!err} aria-describedby={err ? 'login-err' : undefined} onChange={() => err && setErr('')}/></label>
      <label>الباسورد<span className="pw"><input name="password" type={show ? 'text' : 'password'} dir="ltr" autoComplete="current-password" required aria-invalid={!!err} aria-describedby={err ? 'login-err' : undefined} onChange={() => err && setErr('')}/>
        <button type="button" className="pw-eye" aria-label={show ? 'إخفاء الباسورد' : 'إظهار الباسورد'} aria-pressed={show} onClick={() => setShow(s => !s)}>{show ? <LuEyeOff aria-hidden="true"/> : <LuEye aria-hidden="true"/>}</button></span></label>
      {err && <p id="login-err" className="form-err" role="alert">{err}</p>}
      <button disabled={busy} aria-busy={busy}>{busy ? 'بندخّلك…' : 'دخول'}</button></form>
    <Link className="auth-back" href="/">ارجع للرئيسية</Link></div></div>;
}
