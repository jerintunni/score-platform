"use client";

import { ethers } from "ethers";
import {
  RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { FhevmInstance } from "@/fhevm/fhevmTypes";
import { FhevmDecryptionSignature } from "@/fhevm/FhevmDecryptionSignature";
import { GenericStringStorage } from "@/fhevm/GenericStringStorage";

// Auto-generated files from contract deployment
// Run 'npm run genabi' to regenerate these files
import { ScorePlatformABI } from "@/abi/ScorePlatformABI";
import { ScorePlatformAddresses, type ScorePlatformAddressEntry } from "@/abi/ScorePlatformAddresses";

type ScorePlatformABI = typeof ScorePlatformABI;
type ScorePlatformAddressesType = typeof ScorePlatformAddresses;

type ClearValueType = {
  handle: string;
  clear: string | bigint | boolean;
};

type ScorePlatformInfoType = {
  abi: ScorePlatformABI;
  address?: `0x${string}`;
  chainId?: number;
  chainName?: string;
};

function getScorePlatformByChainId(
  chainId: number | undefined
): ScorePlatformInfoType {
  if (!chainId) {
    return { abi: ScorePlatformABI };
  }

  const entry =
    ScorePlatformAddresses[chainId.toString() as keyof ScorePlatformAddressesType] as ScorePlatformAddressEntry | undefined;

  if (!entry || !entry.address || entry.address === ethers.ZeroAddress) {
    return { abi: ScorePlatformABI, chainId };
  }

  return {
    address: entry.address as `0x${string}`,
    chainId: entry.chainId ?? chainId,
    chainName: entry.chainName,
    abi: ScorePlatformABI,
  };
}

export const useScorePlatform = (parameters: {
  instance: FhevmInstance | undefined;
  fhevmDecryptionSignatureStorage: GenericStringStorage;
  eip1193Provider: ethers.Eip1193Provider | undefined;
  chainId: number | undefined;
  ethersSigner: ethers.JsonRpcSigner | undefined;
  ethersReadonlyProvider: ethers.ContractRunner | undefined;
  sameChain: RefObject<(chainId: number | undefined) => boolean>;
  sameSigner: RefObject<
    (ethersSigner: ethers.JsonRpcSigner | undefined) => boolean
  >;
}) => {
  const {
    instance,
    fhevmDecryptionSignatureStorage,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  } = parameters;

  const [userScoreHandle, setUserScoreHandle] = useState<string | undefined>(undefined);
  const [averageScoreHandle, setAverageScoreHandle] = useState<string | undefined>(undefined);
  const [userRankHandle, setUserRankHandle] = useState<string | undefined>(undefined);
  const [userCount, setUserCount] = useState<number | undefined>(undefined);
  
  const [clearScore, setClearScore] = useState<ClearValueType | undefined>(undefined);
  const [clearAverage, setClearAverage] = useState<ClearValueType | undefined>(undefined);
  const [clearRank, setClearRank] = useState<ClearValueType | undefined>(undefined);
  
  const clearScoreRef = useRef<ClearValueType>(undefined);
  const clearAverageRef = useRef<ClearValueType>(undefined);
  const clearRankRef = useRef<ClearValueType>(undefined);
  
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isDecrypting, setIsDecrypting] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");

  const scorePlatformRef = useRef<ScorePlatformInfoType | undefined>(undefined);
  const isRefreshingRef = useRef<boolean>(isRefreshing);
  const isDecryptingRef = useRef<boolean>(isDecrypting);
  const isSubmittingRef = useRef<boolean>(isSubmitting);

  const scorePlatform = useMemo(() => {
    const c = getScorePlatformByChainId(chainId);
    scorePlatformRef.current = c;
    return c;
  }, [chainId]);

  // Handle deployment not found message separately in useEffect
  useEffect(() => {
    // Only show deployment not found message when chainId is defined and address is missing
    // Don't show message when chainId is undefined or address exists
    if (chainId !== undefined && !scorePlatform.address) {
      setMessage(`ScorePlatform deployment not found for chainId=${chainId}.`);
    } else {
      // Clear deployment error message if chainId is undefined or address exists
      // Use a callback to check if current message is the deployment error message
      setMessage((prevMessage) => {
        if (typeof prevMessage === 'string' && prevMessage.startsWith('ScorePlatform deployment not found for chainId=')) {
          return "";
        }
        return prevMessage;
      });
    }
  }, [chainId, scorePlatform.address]);

  const isDeployed = useMemo(() => {
    if (!scorePlatform) {
      return undefined;
    }
    return Boolean(scorePlatform.address && scorePlatform.address !== ethers.ZeroAddress);
  }, [scorePlatform]);

  const canGetStatistics = useMemo(() => {
    return scorePlatform.address && ethersReadonlyProvider && !isRefreshing;
  }, [scorePlatform.address, ethersReadonlyProvider, isRefreshing]);

  const refreshStatistics = useCallback(() => {
    if (isRefreshingRef.current) {
      return;
    }

    if (
      !scorePlatformRef.current ||
      !scorePlatformRef.current?.chainId ||
      !scorePlatformRef.current?.address ||
      !ethersReadonlyProvider ||
      !ethersSigner
    ) {
      setUserScoreHandle(undefined);
      setAverageScoreHandle(undefined);
      setUserRankHandle(undefined);
      setUserCount(undefined);
      return;
    }

    isRefreshingRef.current = true;
    setIsRefreshing(true);

    const thisChainId = scorePlatformRef.current.chainId;
    const thisScorePlatformAddress = scorePlatformRef.current.address;
    const userAddress = ethersSigner.address;

    const contract = new ethers.Contract(
      thisScorePlatformAddress,
      scorePlatformRef.current.abi,
      ethersReadonlyProvider
    );

    Promise.all([
      contract.getUserStatistics(userAddress),
      contract.getUserCount(),
    ])
      .then(([stats, count]) => {
        if (
          sameChain.current(thisChainId) &&
          thisScorePlatformAddress === scorePlatformRef.current?.address
        ) {
          setUserScoreHandle(stats[0]);
          setUserRankHandle(stats[1]);
          setAverageScoreHandle(stats[2]);
          setUserCount(Number(stats[3]));
        }

        isRefreshingRef.current = false;
        setIsRefreshing(false);
      })
      .catch((e) => {
        setMessage("getUserStatistics() call failed! error=" + e);
        isRefreshingRef.current = false;
        setIsRefreshing(false);
      });
  }, [ethersReadonlyProvider, ethersSigner, sameChain]);

  useEffect(() => {
    refreshStatistics();
  }, [refreshStatistics]);

  const canSubmit = useMemo(() => {
    return (
      scorePlatform.address &&
      instance &&
      ethersSigner &&
      !isRefreshing &&
      !isSubmitting
    );
  }, [scorePlatform.address, instance, ethersSigner, isRefreshing, isSubmitting]);

  const submitScore = useCallback(
    (score: number) => {
      if (isRefreshingRef.current || isSubmittingRef.current) {
        return;
      }

      if (!scorePlatform.address || !instance || !ethersSigner || score <= 0) {
        return;
      }

      const thisChainId = chainId;
      const thisScorePlatformAddress = scorePlatform.address;
      const thisEthersSigner = ethersSigner;

      isSubmittingRef.current = true;
      setIsSubmitting(true);
      setMessage(`Start submitting score ${score}...`);

      const run = async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));

        const isStale = () =>
          thisScorePlatformAddress !== scorePlatformRef.current?.address ||
          !sameChain.current(thisChainId) ||
          !sameSigner.current(thisEthersSigner);

        try {
          const input = instance.createEncryptedInput(
            thisScorePlatformAddress,
            thisEthersSigner.address
          );
          input.add32(score);

          const enc = await input.encrypt();

          if (isStale()) {
            setMessage(`Ignore submit score`);
            return;
          }

          setMessage(`Call submitScore...`);

          const contract = new ethers.Contract(
            thisScorePlatformAddress,
            scorePlatform.abi,
            thisEthersSigner
          );

          const tx = await contract.submitScore(enc.handles[0], enc.inputProof);

          setMessage(`Wait for tx:${tx.hash}...`);

          const receipt = await tx.wait();

          setMessage(`Submit score completed`);

          if (isStale()) {
            setMessage(`Ignore submit score`);
            return;
          }

          refreshStatistics();
        } catch (error: any) {
          setMessage(`Submit score failed! ${error.message}`);
        } finally {
          isSubmittingRef.current = false;
          setIsSubmitting(false);
        }
      };

      run();
    },
    [
      ethersSigner,
      scorePlatform.address,
      scorePlatform.abi,
      instance,
      chainId,
      refreshStatistics,
      sameChain,
      sameSigner,
    ]
  );

  const canDecrypt = useMemo(() => {
    return (
      scorePlatform.address &&
      instance &&
      ethersSigner &&
      !isRefreshing &&
      !isDecrypting &&
      userScoreHandle &&
      userScoreHandle !== ethers.ZeroHash
    );
  }, [
    scorePlatform.address,
    instance,
    ethersSigner,
    isRefreshing,
    isDecrypting,
    userScoreHandle,
  ]);

  const decryptStatistics = useCallback(() => {
    if (isRefreshingRef.current || isDecryptingRef.current) {
      return;
    }

    if (!scorePlatform.address || !instance || !ethersSigner) {
      return;
    }

    if (
      userScoreHandle === clearScoreRef.current?.handle &&
      averageScoreHandle === clearAverageRef.current?.handle &&
      userRankHandle === clearRankRef.current?.handle
    ) {
      return;
    }

    if (!userScoreHandle || !averageScoreHandle || !userRankHandle) {
      setClearScore(undefined);
      setClearAverage(undefined);
      setClearRank(undefined);
      clearScoreRef.current = undefined;
      clearAverageRef.current = undefined;
      clearRankRef.current = undefined;
      return;
    }

    const thisChainId = chainId;
    const thisScorePlatformAddress = scorePlatform.address;
    const thisUserScoreHandle = userScoreHandle;
    const thisAverageScoreHandle = averageScoreHandle;
    const thisUserRankHandle = userRankHandle;
    const thisEthersSigner = ethersSigner;

    isDecryptingRef.current = true;
    setIsDecrypting(true);
    setMessage("Start decrypt statistics");

    const run = async () => {
      const isStale = () =>
        thisScorePlatformAddress !== scorePlatformRef.current?.address ||
        !sameChain.current(thisChainId) ||
        !sameSigner.current(thisEthersSigner);

      try {
        const sig = await FhevmDecryptionSignature.loadOrSign(
          instance,
          [scorePlatform.address as `0x${string}`],
          ethersSigner,
          fhevmDecryptionSignatureStorage
        );

        if (!sig) {
          setMessage("Unable to build FHEVM decryption signature");
          return;
        }

        if (isStale()) {
          setMessage("Ignore FHEVM decryption");
          return;
        }

        setMessage("Call FHEVM userDecrypt...");

        const res = await instance.userDecrypt(
          [
            { handle: thisUserScoreHandle, contractAddress: thisScorePlatformAddress },
            { handle: thisAverageScoreHandle, contractAddress: thisScorePlatformAddress },
            { handle: thisUserRankHandle, contractAddress: thisScorePlatformAddress },
          ],
          sig.privateKey,
          sig.publicKey,
          sig.signature,
          sig.contractAddresses,
          sig.userAddress,
          sig.startTimestamp,
          sig.durationDays
        );

        setMessage("FHEVM userDecrypt completed!");

        if (isStale()) {
          setMessage("Ignore FHEVM decryption");
          return;
        }

        setClearScore({ handle: thisUserScoreHandle, clear: res[thisUserScoreHandle] });
        setClearAverage({ handle: thisAverageScoreHandle, clear: res[thisAverageScoreHandle] });
        setClearRank({ handle: thisUserRankHandle, clear: res[thisUserRankHandle] });
        
        clearScoreRef.current = {
          handle: thisUserScoreHandle,
          clear: res[thisUserScoreHandle],
        };
        clearAverageRef.current = {
          handle: thisAverageScoreHandle,
          clear: res[thisAverageScoreHandle],
        };
        clearRankRef.current = {
          handle: thisUserRankHandle,
          clear: res[thisUserRankHandle],
        };

        setMessage(
          `Decrypted - Score: ${clearScoreRef.current.clear}, Average: ${clearAverageRef.current.clear}, Rank: ${clearRankRef.current.clear}`
        );
      } catch (error: any) {
        console.error("Decryption failed:", error);
        setMessage("Decryption failed");
      } finally {
        isDecryptingRef.current = false;
        setIsDecrypting(false);
      }
    };

    run();
  }, [
    fhevmDecryptionSignatureStorage,
    ethersSigner,
    scorePlatform.address,
    instance,
    userScoreHandle,
    averageScoreHandle,
    userRankHandle,
    chainId,
    sameChain,
    sameSigner,
  ]);

  return {
    contractAddress: scorePlatform.address,
    canDecrypt,
    canGetStatistics,
    canSubmit,
    submitScore,
    decryptStatistics,
    refreshStatistics,
    isDecrypted: Boolean(
      clearScore && clearScore.handle === userScoreHandle
    ),
    message,
    clearScore: clearScore?.clear,
    clearAverage: clearAverage?.clear,
    clearRank: clearRank?.clear,
    userScoreHandle,
    averageScoreHandle,
    userRankHandle,
    userCount,
    isDecrypting,
    isRefreshing,
    isSubmitting,
    isDeployed,
  };
};

