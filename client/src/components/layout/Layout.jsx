import Sidebar from './Sidebar.jsx';
export default function Layout({ tabs, children }) {
  return <div className="shell"><Sidebar tabs={tabs} /><main>{children}</main></div>;
}
