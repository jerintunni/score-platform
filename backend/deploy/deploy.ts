import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;
  const { network } = hre;

  const deployedScorePlatform = await deploy("ScorePlatform", {
    from: deployer,
    log: true,
    waitConfirmations: network.name === "sepolia" ? 1 : undefined,
  });

  console.log(`ScorePlatform contract: `, deployedScorePlatform.address);
};
export default func;
func.id = "deploy_scorePlatform"; // id required to prevent reexecution
func.tags = ["ScorePlatform"];

