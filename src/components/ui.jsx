import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  ChevronRight,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import { spark } from "../data";
import { fmt, pln } from "../utils/format.js";
export { fmt, pln };
export function Chart({
  data,
  color = "#80e5bc",
  height = 240,
  grid = false,
  tip = true,
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 10, right: 4, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.2} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        {grid && (
          <CartesianGrid
            vertical={false}
            stroke="#20232b"
            strokeDasharray="3 5"
          />
        )}
        <XAxis dataKey="i" hide />
        <Area
          type="monotone"
          dataKey="v"
          stroke={color}
          strokeWidth={2}
          fill="url(#fill)"
          dot={false}
          activeDot={{ r: 4 }}
        />
        {tip && (
          <Tooltip
            contentStyle={{
              background: "#191c23",
              border: "1px solid #30333b",
              borderRadius: 8,
              fontSize: 12,
            }}
            formatter={(v) => [fmt(v), "Wartość"]}
          />
        )}
      </AreaChart>
    </ResponsiveContainer>
  );
}
export function Heading({ over, title, desc, actions }) {
  return (
    <div className="heading">
      <div>
        <label>{over}</label>
        <h1>{title}</h1>
        {desc && <p>{desc}</p>}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  );
}
export function Banner({
  title = "Wersja demonstracyjna",
  text = "Wartości i notowania są syntetyczne. Zlecenia nie są wysyłane na giełdę.",
}) {
  return (
    <div className="banner">
      <span>
        <Sparkles size={16} />
      </span>
      <div>
        <b>{title}</b>
        <small>{text}</small>
      </div>
    </div>
  );
}
export function Btn({ children, onClick, quiet = false, disabled = false }) {
  return (
    <button
      className={"btn " + (quiet ? "quiet" : "primary")}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
export function Stat({
  label,
  value,
  change,
  changeTone = "positive",
  sub,
  Icon,
}) {
  return (
    <div className="stat">
      <div className="stathead">
        {label}
        <span>{Icon && <Icon size={16} />}</span>
      </div>
      <b className="statvalue">{value}</b>
      <div className="statfoot">
        {change && (
          <strong className={changeTone}>
            {changeTone === "negative" ? (
              <ArrowDownRight size={14} />
            ) : (
              <ArrowUpRight size={14} />
            )}
            {change}
          </strong>
        )}
        <small>{sub}</small>
      </div>
    </div>
  );
}
export function CryptoName({ s }) {
  return (
    <div className="crypto-name">
      <i style={{ color: s.color, background: s.color + "20" }}>
        {s.ticker[0]}
      </i>
      <span>
        <b>{s.ticker}</b>
        <small>{s.name}</small>
      </span>
    </div>
  );
}
export function Section({ title, action, onClick, children, cls = "" }) {
  return (
    <section className={"panel " + cls}>
      <div className="sectionhead">
        <h2>{title}</h2>
        {action && (
          <button onClick={onClick}>
            {action}
            <ChevronRight size={14} />
          </button>
        )}
      </div>
      {children}
    </section>
  );
}
export function locationHash(path) {
  window.location.hash = "#" + path;
}
