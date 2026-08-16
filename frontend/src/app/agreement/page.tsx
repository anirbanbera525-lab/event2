"use client";

import { useState, useEffect, useCallback } from "react";
import WalletConnect from "../../components/WalletConnect";
import { payRent, releaseDeposit, createAgreement, payDeposit, getAgreement } from "../../services/soroban";

export default function AgreementDashboard() {
    const [pubKey, setPubKey] = useState<string | null>(null);
    const [role, setRole] = useState<"landlord" | "tenant">("landlord");
    const [deduction, setDeduction] = useState<number>(0);
    const [message, setMessage] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(false);
    
    const [agreementDetails, setAgreementDetails] = useState<any>(null);
    const [fetching, setFetching] = useState<boolean>(false);

    // Create Agreement State
    const [newTenant, setNewTenant] = useState<string>("");
    const [newRent, setNewRent] = useState<number>(1000);
    const [newDeposit, setNewDeposit] = useState<number>(2000);
    const [startDate, setStartDate] = useState<string>("");
    const [endDate, setEndDate] = useState<string>("");

    // Target agreement ID for interactions
    const [targetAgreementId, setTargetAgreementId] = useState<number>(1);

    const fetchAgreement = useCallback(async () => {
        if (!pubKey || targetAgreementId <= 0 || isNaN(targetAgreementId)) {
            setAgreementDetails(null);
            return;
        }
        setFetching(true);
        try {
            const data = await getAgreement(pubKey, targetAgreementId);
            setAgreementDetails(data);
        } catch (error: any) {
            // Silently handle error to avoid Next.js error overlay
            setAgreementDetails(null);
        } finally {
            setFetching(false);
        }
    }, [pubKey, targetAgreementId]);

    useEffect(() => {
        fetchAgreement();
    }, [fetchAgreement]);

    const getStatusString = (status: any) => {
        if (!status) return "Unknown";
        if (typeof status === 'string') return status;
        if (Array.isArray(status)) return status[0];
        if (typeof status === 'object') return status.tag || Object.keys(status)[0];
        return String(status);
    };

    const handleCreateAgreement = async () => {
        if (!pubKey) return setMessage("Connect wallet first.");
        if (!newTenant) return setMessage("Enter tenant address.");
        if (!startDate || !endDate) return setMessage("Enter dates.");
        
        setLoading(true);
        setMessage("Creating agreement... Awaiting wallet signature.");
        try {
            const startUnix = Math.floor(new Date(startDate).getTime() / 1000);
            const endUnix = Math.floor(new Date(endDate).getTime() / 1000);
            
            const result = await createAgreement(pubKey, newTenant, newRent * 10000000, newDeposit * 10000000, startUnix, endUnix);
            if (result.success) {
                let msg = `Agreement created successfully! Hash: ${result.hash}`;
                if (result.returnValue !== undefined) {
                    const newId = Number(result.returnValue);
                    setTargetAgreementId(newId);
                    msg += ` (Switched to Agreement ID ${newId})`;
                } else {
                    msg += ` (Update Target ID if needed)`;
                }
                setMessage(msg);
            }
        } catch (error: any) {
            console.error(error);
            setMessage(`Failed to create agreement: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };

    const handleReleaseDeposit = async () => {
        if (!pubKey) return setMessage("Please connect your wallet first.");
        if (!agreementDetails) return setMessage("Agreement not found. Please check Target ID.");
        if (getStatusString(agreementDetails.status).toLowerCase() !== 'active') {
            return setMessage("Agreement must be Active to release deposit.");
        }
        
        const deductionStroops = deduction * 10000000;
        if (deductionStroops > Number(agreementDetails.deposit)) {
            return setMessage("Deduction cannot exceed the deposit amount.");
        }

        setLoading(true);
        setMessage(`Releasing deposit with deduction: ${deduction} XLM... Awaiting wallet signature.`);
        try {
            const result = await releaseDeposit(pubKey, targetAgreementId, deductionStroops);
            if (result.success) {
                setMessage(`Deposit released successfully! Hash: ${result.hash}`);
                fetchAgreement();
            }
        } catch (error: any) {
            console.error(error);
            const msg = error.message.includes("InvalidAction") ? "Contract panicked! Check if agreement exists and is in the correct status." : error.message;
            setMessage(`Failed to release deposit: ${msg}`);
        } finally {
            setLoading(false);
        }
    };

    const handlePayRent = async () => {
        if (!pubKey) return setMessage("Connect wallet first.");
        if (!agreementDetails) return setMessage("Agreement not found. Please check Target ID.");
        if (getStatusString(agreementDetails.status).toLowerCase() !== 'active') {
            return setMessage("Agreement must be Active to pay rent.");
        }

        setLoading(true);
        setMessage("Paying rent... Awaiting wallet signature.");
        try {
            const rentAmount = Number(agreementDetails.rent);
            const result = await payRent(pubKey, targetAgreementId, rentAmount); 
            if (result.success) {
                setMessage(`Rent paid successfully! Hash: ${result.hash}`);
                fetchAgreement();
            }
        } catch (error: any) {
            const msg = error.message.includes("InvalidAction") ? "Contract panicked! Is the agreement active?" : error.message;
            setMessage(`Failed to pay rent: ${msg}`);
        } finally {
            setLoading(false);
        }
    };

    const handlePayDeposit = async () => {
        if (!pubKey) return setMessage("Connect wallet first.");
        if (!agreementDetails) return setMessage("Agreement not found. Please check Target ID.");
        if (getStatusString(agreementDetails.status).toLowerCase() !== 'pending') {
            return setMessage("Agreement must be Pending to pay deposit.");
        }

        setLoading(true);
        setMessage("Paying deposit... Awaiting wallet signature.");
        try {
            const result = await payDeposit(pubKey, targetAgreementId);
            if (result.success) {
                setMessage(`Deposit paid successfully! Hash: ${result.hash}`);
                fetchAgreement();
            }
        } catch (error: any) {
            const msg = error.message.includes("InvalidAction") ? "Contract panicked! Is the agreement pending?" : error.message;
            setMessage(`Failed to pay deposit: ${msg}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-950 p-8 font-sans text-gray-200">
            <div className="max-w-5xl mx-auto">
                <header className="mb-10">
                    <h1 className="text-4xl font-extrabold tracking-tight text-white mb-2">Rental Agreement Dashboard</h1>
                    <p className="text-gray-400">Manage your Soroban blockchain rental agreements securely.</p>
                </header>
                
                <div className="mb-10">
                    <WalletConnect pubKey={pubKey} setPubKey={setPubKey} />
                </div>

                <div className="mb-8 flex gap-4 bg-gray-900 p-2 rounded-xl border border-gray-800 w-fit shadow-md">
                    <button 
                        className={`px-6 py-2 rounded-lg font-bold transition-all ${role === 'landlord' ? 'bg-blue-600 text-white shadow' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
                        onClick={() => setRole("landlord")}
                    >
                        View as Landlord
                    </button>
                    <button 
                        className={`px-6 py-2 rounded-lg font-bold transition-all ${role === 'tenant' ? 'bg-blue-600 text-white shadow' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
                        onClick={() => setRole("tenant")}
                    >
                        View as Tenant
                    </button>
                </div>

                <div className="border border-gray-700 rounded-2xl p-8 bg-gray-800 shadow-xl max-w-3xl">
                    <div className="flex justify-between items-center mb-6 border-b border-gray-700 pb-4">
                        <h2 className="text-2xl font-bold text-white">Agreement Details</h2>
                        <div className="flex items-center gap-4">
                            <button onClick={fetchAgreement} className="text-sm bg-gray-700 hover:bg-gray-600 px-3 py-1 rounded text-white transition-colors">
                                {fetching ? "Refreshing..." : "Refresh"}
                            </button>
                            <div className="flex items-center gap-2">
                                <label className="text-sm text-gray-400 font-medium">Target ID:</label>
                                <input 
                                    type="number" 
                                    value={targetAgreementId || ""} 
                                    onChange={(e) => {
                                        const val = parseInt(e.target.value);
                                        setTargetAgreementId(isNaN(val) ? 0 : val);
                                    }}
                                    className="w-20 px-3 py-1 bg-gray-900 border border-gray-600 rounded-md text-white text-center focus:ring-2 focus:ring-blue-500"
                                    min="1"
                                />
                            </div>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 text-gray-300 bg-gray-900/50 p-6 rounded-xl border border-gray-700/50">
                        <div>
                            <span className="block text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">Rent</span> 
                            <span className="text-xl font-semibold text-white">
                                {agreementDetails ? Number(agreementDetails.rent) / 10000000 : '---'} XLM
                            </span>
                        </div>
                        <div>
                            <span className="block text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">Deposit</span> 
                            <span className="text-xl font-semibold text-white">
                                {agreementDetails ? Number(agreementDetails.deposit) / 10000000 : '---'} XLM
                            </span>
                        </div>
                        <div>
                            <span className="block text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">Status</span> 
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${agreementDetails ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-gray-500/10 text-gray-400 border border-gray-500/20'}`}>
                                <span className={`w-2 h-2 rounded-full mr-2 ${agreementDetails ? 'bg-green-400' : 'bg-gray-400'}`}></span>
                                {agreementDetails ? getStatusString(agreementDetails.status) : 'Not Found'}
                            </span>
                        </div>
                    </div>

                    {role === "landlord" && (
                        <div className="pt-2 flex flex-col gap-8">
                            <div>
                                <h3 className="text-xl font-bold text-white mb-3">Create New Agreement</h3>
                                <p className="text-sm text-gray-400 mb-6">Initialize a new rental agreement on the Soroban blockchain.</p>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                    <input 
                                        type="text" 
                                        placeholder="Tenant Stellar Address (G...)" 
                                        value={newTenant}
                                        onChange={(e) => setNewTenant(e.target.value)}
                                        className="w-full px-4 py-3 bg-gray-900 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent col-span-1 md:col-span-2"
                                    />
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium">Rent</span>
                                        <input type="number" value={newRent} onChange={(e) => setNewRent(Number(e.target.value))} className="w-full pl-16 pr-4 py-3 bg-gray-900 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500" />
                                    </div>
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium">Deposit</span>
                                        <input type="number" value={newDeposit} onChange={(e) => setNewDeposit(Number(e.target.value))} className="w-full pl-20 pr-4 py-3 bg-gray-900 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500" />
                                    </div>
                                    <div>
                                        <label className="block text-sm text-gray-500 mb-1">Start Date</label>
                                        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full px-4 py-3 bg-gray-900 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500" />
                                    </div>
                                    <div>
                                        <label className="block text-sm text-gray-500 mb-1">End Date</label>
                                        <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full px-4 py-3 bg-gray-900 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500" />
                                    </div>
                                </div>
                                <button 
                                    onClick={handleCreateAgreement}
                                    disabled={loading}
                                    className="bg-green-600 hover:bg-green-500 text-white px-8 py-3 rounded-lg font-bold shadow-lg transition-all disabled:opacity-50 w-full md:w-auto"
                                >
                                    {loading ? "Processing..." : "Create Agreement"}
                                </button>
                            </div>

                            <hr className="border-gray-700" />

                            {getStatusString(agreementDetails?.status).toLowerCase() === 'active' ? (
                                <div>
                                    <h3 className="text-xl font-bold text-white mb-3">Release Deposit (ID: {targetAgreementId})</h3>
                                    <p className="text-sm text-gray-400 mb-6">Enter deduction amount for any damages before releasing the deposit.</p>
                                    
                                    <div className="flex items-center gap-4">
                                        <div className="relative flex-1 max-w-xs">
                                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium">XLM</span>
                                            <input 
                                                type="number" 
                                                value={deduction}
                                                onChange={(e) => setDeduction(Number(e.target.value))}
                                                className="w-full pl-14 pr-4 py-3 bg-gray-900 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                                min="0"
                                                placeholder="0.00"
                                            />
                                        </div>
                                        <button 
                                            onClick={handleReleaseDeposit}
                                            disabled={loading}
                                            className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-3 rounded-lg font-bold shadow-lg transition-all disabled:opacity-50"
                                        >
                                            {loading ? "Processing..." : "Release Funds"}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="p-4 bg-gray-900/80 border border-gray-700 rounded-lg text-gray-400 text-sm">
                                    Release Deposit is only available when the agreement status is Active. Current status: {getStatusString(agreementDetails?.status)}
                                </div>
                            )}
                    </div>
                    )}

                    {role === "tenant" && (
                        <div className="pt-2">
                            <h3 className="text-xl font-bold text-white mb-3">Actions for Agreement ID {targetAgreementId}</h3>
                            
                            {getStatusString(agreementDetails?.status).toLowerCase() === 'pending' && (
                                <>
                                    <p className="text-sm text-gray-400 mb-6">Pay your deposit to activate the lease.</p>
                                    <button 
                                        onClick={handlePayDeposit}
                                        disabled={loading}
                                        className="bg-purple-600 hover:bg-purple-500 text-white px-8 py-3 rounded-lg font-bold shadow-lg transition-all disabled:opacity-50"
                                    >
                                        {loading ? "Processing..." : "Pay Deposit"}
                                    </button>
                                </>
                            )}
                            
                            {getStatusString(agreementDetails?.status).toLowerCase() === 'active' && (
                                <>
                                    <p className="text-sm text-gray-400 mb-6">Your lease is active. Pay your monthly rent.</p>
                                    <button 
                                        onClick={handlePayRent}
                                        disabled={loading}
                                        className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-3 rounded-lg font-bold shadow-lg transition-all disabled:opacity-50"
                                    >
                                        {loading ? "Processing..." : `Pay Rent (${agreementDetails ? Number(agreementDetails.rent) / 10000000 : '...'} XLM)`}
                                    </button>
                                </>
                            )}

                            {['completed', 'terminated', 'unknown', 'not found'].includes(getStatusString(agreementDetails?.status).toLowerCase()) && (
                                <div className="p-4 bg-gray-900/80 border border-gray-700 rounded-lg text-gray-400 text-sm">
                                    No actions available for current status: {getStatusString(agreementDetails?.status)}
                                </div>
                            )}
                        </div>
                    )}

                    {message && (
                        <div className="mt-8 p-4 bg-blue-900/40 border border-blue-500/30 text-blue-300 rounded-lg shadow-inner font-medium flex items-center break-all">
                            <svg className="w-5 h-5 mr-3 text-blue-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
                            {message}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
