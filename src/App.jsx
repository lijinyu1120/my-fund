import React, { useMemo, useState, useEffect } from "react";
import PriceHistoryChart from "./components/PriceHistoryChart.jsx";

const DATA_URL = import.meta.env.VITE_DATA_URL;

function Change({ value }) {
  if (value === null || value === undefined || value === "--")
    return <div className="change neu">涨跌: --</div>;
  const s = String(value);
  if (s.startsWith("+")) return <div className="change pos">涨跌: {s}</div>;
  if (s.startsWith("-")) return <div className="change neg">涨跌: {s}</div>;
  return <div className="change neu">涨跌: {s}</div>;
}
const Cell = ({ children }) => <td>{children ?? "--"}</td>;
const format = (v, suf = "") =>
  v === null || v === undefined || v === "" ? "--" : `${v}${suf}`;


export default function App() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  useEffect(() => {
    const ctrl = new AbortController();
    let cancelled = false;
  
    (async () => {
      try {
        setLoading(true);
        setErr(null);
  
        if (!DATA_URL) throw new Error("VITE_DATA_URL is not set");
  
        // Cache-busting query only for index.html refresh scenarios; remove if you rely purely on TTLs
        const url = `${DATA_URL}${DATA_URL.includes("?") ? "&" : "?"}_=${Date.now()}`;
        const res = await fetch(url, {
          signal: ctrl.signal,
          // If your CloudFront/S3 is private and you front with a custom domain + cookies, consider credentials options
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
  
        const data = await res.json();
        if (!cancelled) setRows(Array.isArray(data) ? data : []);
      } catch (e) {
        // Ignore aborts triggered by StrictMode/HMR/unmount
        if (e && (e.name === "AbortError" || String(e).includes("aborted"))) return;
        if (!cancelled) setErr(e.message || String(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
  
    return () => {
      cancelled = true;
      ctrl.abort();
    };
  }, []);
  
  const cleaned = useMemo(() => {
    return (rows || []).filter(
      (r) =>
        r &&
        Object.keys(r).some(
          (k) =>
            k !== "timestamp" &&
            r[k] !== null &&
            r[k] !== undefined &&
            r[k] !== ""
        )
    );
  }, [rows]);

  const [idx, setIdx] = useState(0);
  useEffect(() => {
    setIdx(Math.max(cleaned.length - 1, 0));
  }, [cleaned.length]);

  const row = cleaned[idx] || {};

  // Adjust these labels if your JSON uses different names
  const indicators = [
    "价格",
    "涨跌额",
    "最差收益率(YTW)",
    "到期收益率(YTM)",
    "流动性分数",
    "G利差",
    "I利差",
    "T利差",
    "Z利差",
    "麦考利久期",
    "修正久期",
    "凸性",
  ];

  if (loading) return <div style={{ padding: 24 }}>Loading…</div>;
  if (err) return <div style={{ padding: 24, color: "crimson" }}>Load error: {err}</div>;

  return (
    <div className="container">
      <div className="header">
        <h1>债券数据仪表板</h1>
      </div>

      <div className="grid">
        <div className="card">
          <div className="section-title">市场估值</div>
          <div className="price-grid">
            <div className="price-card">
              <h3>持仓</h3>
            </div>
            <div className="price-card">
              <h3>中间价</h3>
              <div className="price mid">{format(row["价格_中间价"])}</div>
              <div className="sub">
                收益率: {format(row["最差收益率(YTW)_中间价"], "%")}
              </div>
              <Change value={row["涨跌额_中间价"] ?? "--"} />
            </div>
            <div className="price-card">
              <h3>最新净值</h3>
              <Change value={row["涨跌额_中间价"] ?? "--"} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="section-title">价格走势图</div>
          <PriceHistoryChart rows={cleaned} height={300} startDate="2025-08-13" />
        </div>
      </div>

      <div className="card">
        <div className="section-title">风险指标</div>
        <table className="table">
          <thead>
            <tr>
              <th>风险指标</th>
              <th>买价</th>
              <th>中间价</th>
              <th>卖价</th>
            </tr>
          </thead>
          <tbody>
            {indicators.map((ind) => {
              const b = row[`${ind}_买价`];
              const m = row[`${ind}_中间价`];
              const s = row[`${ind}_卖价`];
              return (
                <tr key={ind}>
                  <td>{ind}</td>
                  <Cell>{b}</Cell>
                  <Cell>{m}</Cell>
                  <Cell>{s}</Cell>
                </tr>
              );
            })}
            <tr>
              <td>应付利息</td>
              <td colSpan={3}>{format(row["应付利息"])}</td>
            </tr>
            <tr>
              <td>30天成交量</td>
              <td colSpan={3}>{format(row["30天成交量"])}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
