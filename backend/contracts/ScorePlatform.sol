// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint32, externalEuint32, ebool} from "@fhevm/solidity/lib/FHE.sol";
import {SepoliaConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title Score Platform - Privacy-Preserving Score Statistics System
/// @notice A FHEVM-based contract for encrypted score storage and statistics calculation
/// @dev All scores are encrypted and all calculations are performed on ciphertexts
contract ScorePlatform is SepoliaConfig {
    // Mapping from user address to their encrypted score
    mapping(address => euint32) private _userScores;
    
    // Mapping to track if user has submitted before
    mapping(address => bool) private _hasSubmitted;
    
    // Total encrypted sum of all scores
    euint32 private _totalScore;
    
    // Total number of users who submitted scores
    uint32 private _userCount;
    
    // Encrypted average score
    euint32 private _averageScore;
    
    // Mapping from user address to their encrypted rank
    mapping(address => euint32) private _userRanks;

    // List of users who have submitted scores (for ranking iteration)
    address[] private _users;
    
    /// @notice Submit an encrypted score
    /// @param encryptedScore The encrypted score value
    /// @param inputProof The input proof for the encrypted score
    function submitScore(externalEuint32 encryptedScore, bytes calldata inputProof) external {
        euint32 score = FHE.fromExternal(encryptedScore, inputProof);
        
        // Get existing score
        euint32 existingScore = _userScores[msg.sender];
        bool hasExisting = _hasSubmitted[msg.sender];
        
        // If user has existing score, subtract it from total first
        if (hasExisting) {
            _totalScore = FHE.sub(_totalScore, existingScore);
        } else {
            // New user, increment count
            _userCount++;
            _hasSubmitted[msg.sender] = true;

            // Track user for future ranking iterations
            _users.push(msg.sender);
        }
        
        // Store the new score
        _userScores[msg.sender] = score;
        
        // Add new score to total
        _totalScore = FHE.add(_totalScore, score);
        
        // Recalculate average
        if (_userCount > 0) {
            _averageScore = FHE.div(_totalScore, _userCount);
        }
        
        // Grant ACL permissions
        FHE.allowThis(score);
        FHE.allow(score, msg.sender);
        FHE.allowThis(_totalScore);
        FHE.allowThis(_averageScore);
        FHE.allow(_averageScore, msg.sender);
        
        // Recompute true ranks for all users:
        // rank(u) = 1 + count{ v != u | score[v] > score[u] }
        uint256 n = _users.length;
        for (uint256 i = 0; i < n; i++) {
            address ui = _users[i];
            euint32 si = _userScores[ui];
            euint32 ri = FHE.asEuint32(1);

            for (uint256 j = 0; j < n; j++) {
                if (i == j) {
                    continue;
                }
                address uj = _users[j];
                euint32 sj = _userScores[uj];

                ebool isGreater = FHE.gt(sj, si);
                euint32 inc = FHE.select(isGreater, FHE.asEuint32(1), FHE.asEuint32(0));
                ri = FHE.add(ri, inc);
            }

            _userRanks[ui] = ri;
            FHE.allowThis(ri);
            FHE.allow(ri, ui);
        }
    }
    
    /// @notice Get the encrypted score for a user
    /// @param user The address of the user
    /// @return The encrypted score
    function getUserScore(address user) external view returns (euint32) {
        return _userScores[user];
    }
    
    /// @notice Get the encrypted total score
    /// @return The encrypted total score
    function getTotalScore() external view returns (euint32) {
        return _totalScore;
    }
    
    /// @notice Get the encrypted average score
    /// @return The encrypted average score
    function getAverageScore() external view returns (euint32) {
        return _averageScore;
    }
    
    /// @notice Get the total number of users
    /// @return The number of users who submitted scores
    function getUserCount() external view returns (uint32) {
        return _userCount;
    }
    
    /// @notice Get the encrypted rank for a user
    /// @param user The address of the user
    /// @return The encrypted rank
    function getUserRank(address user) external view returns (euint32) {
        return _userRanks[user];
    }
    
    /// @notice Get all statistics for a user (score, rank, average)
    /// @param user The address of the user
    /// @return score The encrypted score
    /// @return rank The encrypted rank
    /// @return average The encrypted average score
    /// @return totalUsers The total number of users
    function getUserStatistics(address user) external view returns (
        euint32 score,
        euint32 rank,
        euint32 average,
        uint32 totalUsers
    ) {
        return (
            _userScores[user],
            _userRanks[user],
            _averageScore,
            _userCount
        );
    }
}

