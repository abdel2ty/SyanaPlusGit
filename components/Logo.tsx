// The brand mark: the same logo as the opening screen, with the shine passing over the plus. Used everywhere the logo appears.
export default function Logo({ className = '', alt = 'صيانة بلس' }: { className?: string; alt?: string }) {
  return <span className={'brandmark logo ' + className}><img src="/logo-light.png" alt={alt} draggable={false} /><i className="plus-shine" aria-hidden="true" /></span>;
}
