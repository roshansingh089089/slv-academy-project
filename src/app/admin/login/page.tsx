import Link from 'next/link';
import { AdminLoginForm } from './admin-login-form';

export default function AdminLoginPage() {
  return <main className="admin-login-page"><div className="admin-login-card"><Link className="admin-brand" href="/"><span className="admin-brand-mark" aria-hidden="true">✦</span><span>SLV Academy<small>Learn with clarity</small></span></Link><div className="admin-kicker">Secure staff access</div><h1>Welcome back.</h1><p className="admin-intro">Sign in to the academy workspace.</p><AdminLoginForm/><p className="admin-login-foot">Administrator accounts are created by an authorised operator. <Link href="/">Return to website</Link></p></div></main>;
}
