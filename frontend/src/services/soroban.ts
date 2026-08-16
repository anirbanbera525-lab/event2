import { requestAccess, setAllowed, signTransaction } from '@stellar/freighter-api';
import { rpc, TransactionBuilder, Networks, xdr, Address, nativeToScVal, Contract, scValToNative } from '@stellar/stellar-sdk';

const SERVER_URL = process.env.NEXT_PUBLIC_SOROBAN_SERVER_URL || 'https://soroban-testnet.stellar.org:443';
const NETWORK_PASSPHRASE = process.env.NEXT_PUBLIC_SOROBAN_NETWORK_PASSPHRASE || Networks.TESTNET;
const server = new rpc.Server(SERVER_URL);
// The factory contract ID
const FACTORY_CONTRACT_ID = process.env.NEXT_PUBLIC_RENTAL_CONTRACT_ID || '';

export async function connectWallet(auto: boolean = false): Promise<string | null> {
    try {
        if (!auto) {
            const isAllowed = await setAllowed();
            if (!isAllowed) return null;
        }
        const access = await requestAccess();
        const publicKey = typeof access === 'string' ? access : (access as any).address || (access as any).publicKey || String(access);
        return publicKey;
    } catch (e) {
        console.error("Wallet connection failed:", e);
        return null;
    }
}

async function invokeContract(publicKey: string, method: string, args: xdr.ScVal[]) {
    if (!FACTORY_CONTRACT_ID) throw new Error("Contract ID not set in environment (NEXT_PUBLIC_RENTAL_CONTRACT_ID)");
    
    // 1. Get account
    const account = await server.getAccount(publicKey);
    
    // 2. Build the invokeHostFunction operation
    const contract = new Contract(FACTORY_CONTRACT_ID);
    const operation = contract.call(method, ...args);

    // 3. Build the transaction
    const tx = new TransactionBuilder(account, {
        fee: '10000',
        networkPassphrase: NETWORK_PASSPHRASE,
    })
    .addOperation(operation)
    .setTimeout(30)
    .build();

    // 4. Prepare the transaction for Soroban (simulates and adds footprint)
    let preparedTx;
    try {
        preparedTx = await server.prepareTransaction(tx);
    } catch (e: any) {
        console.error("Simulation failed:", e);
        throw new Error(`Simulation failed: ${e.message || 'Unknown error'}`);
    }

    // 5. Sign with Freighter
    const { signedTxXdr, error } = await signTransaction(preparedTx.toXDR(), { 
        networkPassphrase: NETWORK_PASSPHRASE
    }) as any;
    
    if (error) {
        throw new Error("Wallet signing failed: " + (error.message || error));
    }

    const signedTx = TransactionBuilder.fromXDR(signedTxXdr, NETWORK_PASSPHRASE);

    // 6. Submit the transaction
    let response;
    try {
        response = await server.sendTransaction(signedTx as any);
    } catch (e: any) {
        console.error("Submit failed:", e);
        throw new Error(`Transaction submission failed: ${e.message || 'Unknown error'}`);
    }
    
    // 7. Wait for transaction to complete
    if (response.status === "PENDING") {
        let txResponse = await server.getTransaction(response.hash);
        while (txResponse.status === "NOT_FOUND") {
            await new Promise(resolve => setTimeout(resolve, 1000));
            txResponse = await server.getTransaction(response.hash);
        }
        if (txResponse.status === "SUCCESS") {
            let returnValue = undefined;
            if (txResponse.returnValue) {
                try {
                    returnValue = scValToNative(txResponse.returnValue);
                } catch (err) {
                    console.error("Could not parse return value", err);
                }
            }
            return { success: true, hash: response.hash, returnValue };
        } else {
            throw new Error(`Transaction failed: ${txResponse.status}`);
        }
    }
    throw new Error(`Failed to submit: ${response.status}`);
}

export async function releaseDeposit(publicKey: string, agreementId: number, deduction: number) {
    // contract args: env, agreement_id: u64, deduction: i128
    const args = [
        nativeToScVal(agreementId, { type: 'u64' }),
        nativeToScVal(deduction, { type: 'i128' })
    ];
    return invokeContract(publicKey, 'release_deposit', args);
}

export async function payDeposit(publicKey: string, agreementId: number) {
    const args = [
        nativeToScVal(agreementId, { type: 'u64' })
    ];
    return invokeContract(publicKey, 'pay_deposit', args);
}

export async function payRent(publicKey: string, agreementId: number, amount: number) {
    // contract args: env, agreement_id: u64, amount: i128
    const args = [
        nativeToScVal(agreementId, { type: 'u64' }),
        nativeToScVal(amount, { type: 'i128' })
    ];
    return invokeContract(publicKey, 'pay_rent', args);
}

export async function createAgreement(
    publicKey: string, 
    tenant: string, 
    rent: number, 
    deposit: number, 
    startDate: number, 
    endDate: number
) {
    const token = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC'; // Testnet XLM Token
    const args = [
        new Address(publicKey).toScVal(),
        new Address(tenant).toScVal(),
        new Address(token).toScVal(),
        nativeToScVal(rent, { type: 'i128' }),
        nativeToScVal(deposit, { type: 'i128' }),
        nativeToScVal(startDate, { type: 'u64' }),
        nativeToScVal(endDate, { type: 'u64' })
    ];
    return invokeContract(publicKey, 'create_agreement', args);
}

export async function getAgreement(publicKey: string, agreementId: number) {
    if (!FACTORY_CONTRACT_ID) throw new Error("Contract ID not set");
    const account = await server.getAccount(publicKey);
    const contract = new Contract(FACTORY_CONTRACT_ID);
    const operation = contract.call('get_agreement', nativeToScVal(agreementId, { type: 'u64' }));

    const tx = new TransactionBuilder(account, { fee: '10000', networkPassphrase: NETWORK_PASSPHRASE })
        .addOperation(operation)
        .setTimeout(30)
        .build();
        
    const simResponse = await server.simulateTransaction(tx);
    
    // @ts-ignore
    if (simResponse.error) {
        // @ts-ignore
        throw new Error(simResponse.error);
    }
    
    // @ts-ignore
    if (simResponse.result && simResponse.result.retval) {
        // @ts-ignore
        return scValToNative(simResponse.result.retval);
    }
    throw new Error("Agreement not found");
}
