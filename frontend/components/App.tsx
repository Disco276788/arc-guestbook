"use client";
import { useEffect, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther, formatEther } from "viem";
import { ConnectButton } from "./ConnectButton";

const ADDR = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x0") as `0x${string}`;
const ABI = [
  { name: "sign", type: "function", stateMutability: "payable", inputs: [{ name: "name", type: "string" }, { name: "message", type: "string" }], outputs: [] },
  { name: "getEntries", type: "function", stateMutability: "view", inputs: [{ name: "offset", type: "uint256" }, { name: "count", type: "uint256" }], outputs: [{ type: "tuple[]", components: [{ name: "signer", type: "address" }, { name: "name", type: "string" }, { name: "message", type: "string" }, { name: "tip", type: "uint256" }, { name: "at", type: "uint256" }] }] },
  { name: "signFee", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "total", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;
const fmt = (a: string) => `${a.slice(0,6)}...${a.slice(-4)}`;

export default function App() {
  const { address, isConnected } = useAccount();
  const [form, setForm] = useState({ name: "", message: "", tip: "0.1" });
  const { data: total, refetch: rTotal } = useReadContract({ address: ADDR, abi: ABI, functionName: "total" });
  const { data: fee } = useReadContract({ address: ADDR, abi: ABI, functionName: "signFee" });
  const { data: entries, refetch: rE } = useReadContract({ address: ADDR, abi: ABI, functionName: "getEntries", args: [BigInt(0), BigInt(30)] });
  const { writeContract, data: txHash, isPending, reset } = useWriteContract();
  const { isSuccess, isLoading: isConfirming } = useWaitForTransactionReceipt({ hash: txHash, query: { enabled: !!txHash } });
  useEffect(() => { if(!isSuccess) return; rTotal(); rE(); reset(); setForm({name:"",message:"",tip:"0.1"}); }, [isSuccess]); // eslint-disable-line
  const busy = isPending || isConfirming;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3"><span className="text-2xl">📖</span><span className="font-bold text-lg">Arc Guestbook</span><span className="text-xs bg-amber-500/20 text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded-full">{total?.toString() ?? "0"} signatures</span></div>
        <ConnectButton />
      </header>
      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-8 space-y-6">
        <div className="text-center"><h1 className="text-4xl font-extrabold bg-gradient-to-br from-amber-400 to-orange-500 bg-clip-text text-transparent">Guestbook 📖</h1><p className="text-gray-400 text-sm mt-1">Leave your mark on-chain forever</p></div>
        {busy && <div className="text-center text-sm text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-xl py-3 animate-pulse">{isPending ? "Confirm in wallet..." : "Processing..."}</div>}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-3">
          <input value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="Your name" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-500" />
          <textarea value={form.message} onChange={e=>setForm(f=>({...f,message:e.target.value}))} rows={2} placeholder="Your message..." className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-500 resize-none" />
          <div className="flex gap-2 items-center"><span className="text-xs text-gray-500">Tip (min {fee?formatEther(fee):"0.1"}):</span><input value={form.tip} onChange={e=>setForm(f=>({...f,tip:e.target.value}))} type="number" className="w-24 bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-sm focus:outline-none" /></div>
          <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"sign",args:[form.name,form.message],value:parseEther(form.tip||"0.1")})} disabled={!isConnected||busy||!form.name||!form.message} className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-black hover:opacity-90 disabled:opacity-40">{busy?"...":"📖 Sign Guestbook"}</button>
        </div>
        <div className="space-y-2">{entries?.map((e,i)=><div key={i} className="bg-gray-900 border border-gray-800 rounded-xl px-4 py-3"><div className="flex justify-between"><span className="font-bold text-amber-400">{e.name}</span><span className="text-xs text-gray-600">{fmt(e.signer)}</span></div><p className="text-sm text-gray-300 mt-1">{e.message}</p></div>)}</div>
      </main>
      <footer className="border-t border-gray-800 py-4 text-center text-gray-600 text-xs">Built on <a href="https://arc.network" target="_blank" rel="noopener noreferrer" className="text-amber-400 hover:underline">Arc Network</a></footer>
    </div>
  );
}
