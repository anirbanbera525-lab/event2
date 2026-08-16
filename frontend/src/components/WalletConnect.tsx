"use client";

import { useState } from "react";
import { connectWallet } from "../services/soroban";

interface WalletConnectProps {
    pubKey: string | null;
    setPubKey: (key: string) => void;
}

export default function WalletConnect({ pubKey, setPubKey }: WalletConnectProps) {
    const [method, setMethod] = useState<"manual" | "auto">("manual");
    const [loading, setLoading] = useState(false);

    const handleConnect = async () => {
        setLoading(true);
        const key = await connectWallet(method === "auto");
        if (key) {
            setPubKey(key);
        }
        setLoading(false);
    };

    return (
        <div className="flex flex-col items-start gap-4 p-5 border border-gray-700 rounded-xl bg-gray-800 shadow-lg w-full max-w-sm">
            <h3 className="text-xl font-bold text-gray-100">Wallet Connection</h3>
            
            {pubKey ? (
                <div className="text-sm text-green-400 bg-green-900/40 border border-green-500/50 p-3 rounded-lg break-all w-full shadow-inner font-mono">
                    Connected: {typeof pubKey === 'string' ? `${pubKey.slice(0, 6)}...${pubKey.slice(-4)}` : 'Connected'}
                </div>
            ) : (
                <div className="flex flex-col gap-3 w-full">
                    <label className="text-sm font-medium text-gray-300">Connection Method</label>
                    <div className="relative">
                        <select 
                            value={method} 
                            onChange={(e) => setMethod(e.target.value as "manual" | "auto")}
                            className="w-full p-3 bg-gray-900 border border-gray-600 rounded-lg text-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
                        >
                            <option value="manual">Manual Connection (Prompt)</option>
                            <option value="auto">Automatic Connection</option>
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-400">
                            <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                        </div>
                    </div>
                    
                    <button 
                        onClick={handleConnect} 
                        disabled={loading}
                        className="mt-2 w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-4 rounded-lg shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? "Connecting..." : "Connect Freighter"}
                    </button>
                </div>
            )}
        </div>
    );
}
