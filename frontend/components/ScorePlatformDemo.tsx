"use client";

import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";
import { useScorePlatform } from "@/hooks/useScorePlatform";
import { useState } from "react";

/**
 * Score Platform - Privacy-Preserving Score Statistics System
 * 
 * This is a completely new frontend page designed for the Score Platform.
 * It provides a clean, user-friendly interface for:
 * - Submitting encrypted scores
 * - Viewing encrypted statistics
 * - Decrypting personal statistics
 */
export const ScorePlatformDemo = () => {
  const { storage: fhevmDecryptionSignatureStorage } = useInMemoryStorage();
  const {
    provider,
    chainId,
    accounts,
    isConnected,
    connect,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
    initialMockChains,
  } = useMetaMaskEthersSigner();

  const {
    instance: fhevmInstance,
    status: fhevmStatus,
    error: fhevmError,
  } = useFhevm({
    provider,
    chainId,
    initialMockChains,
    enabled: true,
  });

  const scorePlatform = useScorePlatform({
    instance: fhevmInstance,
    fhevmDecryptionSignatureStorage,
    eip1193Provider: provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  });

  const [scoreInput, setScoreInput] = useState<string>("");

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-12 border-2 border-indigo-200 text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            🔒 Score Platform
          </h1>
          <p className="text-lg text-gray-600 mb-8">
            Connect your MetaMask wallet to get started
          </p>
          <button
            className="px-8 py-4 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition-colors shadow-lg text-xl"
            onClick={connect}
          >
            Connect to MetaMask
          </button>
        </div>
      </div>
    );
  }

  // Only show deployment error when chainId is defined and contract is not deployed
  if (chainId !== undefined && scorePlatform.isDeployed === false) {
    return (
      <div className="mx-auto p-8">
        <p className="text-red-500 text-xl">
          ScorePlatform contract is not deployed on chainId={chainId}
        </p>
        <p className="text-gray-600 mt-4">
          Please deploy the contract first using: npm run deploy:local
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header Section */}
        <div className="bg-white rounded-2xl shadow-xl p-8 border-2 border-indigo-200">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            🔒 Score Platform
          </h1>
          <p className="text-lg text-gray-600">
            Privacy-Preserving Score Statistics System using FHEVM
          </p>
          <div className="mt-4 flex items-center gap-4 text-sm text-gray-500">
            <span>Chain ID: {chainId ?? "Not Connected"}</span>
            <span>•</span>
            <span>Account: {ethersSigner?.address ? `${ethersSigner.address.slice(0, 6)}...${ethersSigner.address.slice(-4)}` : "Not Connected"}</span>
          </div>
        </div>

        {/* Submit Score Section */}
        <div className="bg-white rounded-2xl shadow-xl p-8 border-2 border-indigo-200">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">📝 Submit Your Score</h2>
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Enter your score (0-100)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={scoreInput}
                onChange={(e) => setScoreInput(e.target.value)}
                placeholder="e.g., 85"
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-lg"
                disabled={!scorePlatform.canSubmit}
              />
            </div>
            <button
              className="px-8 py-3 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
              disabled={!scorePlatform.canSubmit || !scoreInput}
              onClick={() => {
                const score = parseInt(scoreInput);
                if (score >= 0 && score <= 100) {
                  scorePlatform.submitScore(score);
                  setScoreInput("");
                }
              }}
            >
              {scorePlatform.isSubmitting ? (
                <span className="flex items-center gap-2">
                  <span className="animate-spin">⏳</span>
                  Submitting...
                </span>
              ) : (
                "Submit Score"
              )}
            </button>
          </div>
          <p className="mt-4 text-sm text-gray-500">
            Your score will be encrypted locally before being sent to the blockchain.
          </p>
        </div>

        {/* Statistics Display Section */}
        <div className="bg-white rounded-2xl shadow-xl p-8 border-2 border-indigo-200">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">📊 Statistics</h2>
            <button
              className="px-4 py-2 bg-blue-500 text-white font-medium rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={!scorePlatform.canGetStatistics}
              onClick={scorePlatform.refreshStatistics}
            >
              {scorePlatform.isRefreshing ? "Refreshing..." : "🔄 Refresh"}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* User Count Card */}
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
              <div className="text-sm text-blue-600 font-medium mb-1">Total Users</div>
              <div className="text-3xl font-bold text-blue-900">
                {scorePlatform.userCount ?? "—"}
              </div>
            </div>

            {/* Average Score Card */}
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 border border-purple-200">
              <div className="text-sm text-purple-600 font-medium mb-1">Average Score</div>
              <div className="text-3xl font-bold text-purple-900">
                {scorePlatform.isDecrypted && scorePlatform.clearAverage !== undefined
                  ? String(scorePlatform.clearAverage)
                  : "🔒 Encrypted"}
              </div>
            </div>

            {/* Your Rank Card */}
            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
              <div className="text-sm text-green-600 font-medium mb-1">Your Rank</div>
              <div className="text-3xl font-bold text-green-900">
                {scorePlatform.isDecrypted && scorePlatform.clearRank !== undefined
                  ? `#${scorePlatform.clearRank}`
                  : "🔒 Encrypted"}
              </div>
            </div>
          </div>

          {/* Your Score Card */}
          <div className="mt-6 bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-xl p-6 border border-indigo-200">
            <div className="text-sm text-indigo-600 font-medium mb-1">Your Score</div>
            <div className="text-4xl font-bold text-indigo-900">
              {scorePlatform.isDecrypted && scorePlatform.clearScore !== undefined
                ? String(scorePlatform.clearScore)
                : "🔒 Encrypted"}
            </div>
          </div>

          {/* Decrypt Button */}
          {scorePlatform.canDecrypt && (
            <div className="mt-6">
              <button
                className="w-full px-6 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={!scorePlatform.canDecrypt}
                onClick={scorePlatform.decryptStatistics}
              >
                {scorePlatform.isDecrypting ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="animate-spin">⏳</span>
                    Decrypting...
                  </span>
                ) : scorePlatform.isDecrypted ? (
                  "✅ Statistics Decrypted"
                ) : (
                  "🔓 Decrypt My Statistics"
                )}
              </button>
            </div>
          )}
        </div>

        {/* Status Messages */}
        {scorePlatform.message && (
          <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-lg">
            <div className="flex">
              <div className="ml-3">
                <p className="text-sm text-yellow-700">{scorePlatform.message}</p>
              </div>
            </div>
          </div>
        )}

        {/* System Status (Collapsible) */}
        <details className="bg-white rounded-2xl shadow-xl p-6 border-2 border-gray-200">
          <summary className="cursor-pointer text-lg font-semibold text-gray-700">
            🔧 System Status
          </summary>
          <div className="mt-4 space-y-2 text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="font-medium">FHEVM Status:</span>{" "}
                <span className={fhevmStatus === "ready" ? "text-green-600" : "text-yellow-600"}>
                  {fhevmStatus}
                </span>
              </div>
              <div>
                <span className="font-medium">Contract:</span>{" "}
                <span className={scorePlatform.isDeployed ? "text-green-600" : "text-red-600"}>
                  {scorePlatform.isDeployed ? "Deployed" : "Not Deployed"}
                </span>
              </div>
              <div>
                <span className="font-medium">Contract Address:</span>{" "}
                <span className="font-mono text-xs">
                  {scorePlatform.contractAddress || "N/A"}
                </span>
              </div>
              <div>
                <span className="font-medium">FHEVM Instance:</span>{" "}
                <span className={fhevmInstance ? "text-green-600" : "text-red-600"}>
                  {fhevmInstance ? "Ready" : "Not Ready"}
                </span>
              </div>
            </div>
          </div>
        </details>
      </div>
    </div>
  );
};

