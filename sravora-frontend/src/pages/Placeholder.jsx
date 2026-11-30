import useSeo from '../hooks/useSeo.js';
import Button from '../components/ui/Button.jsx';
// Temporary shell for routes built in later phases.
export default function Placeholder({ title }) {
  useSeo(title);
  return (<section className="section"><div className="container-x"><h1 className="text-4xl font-extrabold">{title}</h1>
    <p className="mt-4 max-w-xl text-slate-600">This page is built in a later phase of the frontend.</p><Button to="/" variant="secondary" className="mt-8">Back to home</Button></div></section>);
}
