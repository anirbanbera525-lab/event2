import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24 bg-gray-950 text-gray-200">
      <div className="max-w-3xl text-center space-y-8">
        <h1 className="text-6xl font-extrabold tracking-tight text-white">
          Welcome to <span className="text-blue-500">RentLedger</span>
        </h1>
        <p className="text-xl text-gray-400">
          The blockchain-backed rental agreement system. Secure, transparent, and built on Soroban.
        </p>
        
        <div className="pt-8 flex justify-center">
          <Link 
            href="/agreement" 
            className="inline-block bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 px-10 rounded-full shadow-lg transition-transform hover:scale-105"
          >
            Open Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
