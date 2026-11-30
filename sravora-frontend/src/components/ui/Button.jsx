import { Link } from "react-router-dom";

const styles = {
  primary:
    "bg-electric text-white shadow-sm hover:bg-[#3f58f0] hover:shadow-lg hover:shadow-electric/30",
  secondary:
    "border border-white/20 bg-white/5 text-white backdrop-blur-sm hover:border-white/45 hover:bg-white/10",
  onDark:
    "border border-white/25 bg-white/5 text-white backdrop-blur-sm hover:border-white/50 hover:bg-white/10",
};

export default function Button({
  to,
  variant = "primary",
  className = "",
  children,
  ...rest
}) {
  const cls = `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold transition-all duration-200 active:scale-[0.98] ${styles[variant]} ${className}`;
  return to ? (
    <Link to={to} className={cls} {...rest}>
      {children}
    </Link>
  ) : (
    <button className={cls} {...rest}>
      {children}
    </button>
  );
}
