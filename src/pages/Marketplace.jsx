// src/pages/Marketplace.jsx
import React, { useState, useEffect, useCallback  } from 'react'
import { useAccount, useReadContract, useWriteContract,useWaitForTransactionReceipt,useContractReads   } from 'wagmi'
import { ethers } from 'ethers'
import { CONTRACT_ADDRESSES, DEFAULT_CHAIN } from '../wagmi.config.js'

// 导入ABI - 确保路径正确
import nftMarketplaceABI from '../abis/nftMarketplaceABI.json'
import nftCollectionABI from '../abis/nftCollectionABI.json'

const Marketplace = () => {
  const { address, isConnected } = useAccount()
  const [currentPrice, setCurrentPrice] = useState('0')
  const [poolReserves, setPoolReserves] = useState({ eth: '0', nft: '0' })
  const [userNFTs, setUserNFTs] = useState([])
  const [loading, setLoading] = useState(false)
  const [loadingNFTs, setLoadingNFTs] = useState(false);
  // 获取当前链ID
  const chainId = DEFAULT_CHAIN.id

  // 读取当前NFT价格
  const { data: priceData, refetch: refetchPrice } = useReadContract({
    address: CONTRACT_ADDRESSES.nftMarketplace[chainId],
    abi: nftMarketplaceABI,
    functionName: 'getCurrentPrice',
    watch: true,
    enabled: isConnected
  })

  // 读取池子储备
  const { data: reservesData, refetch: refetchPoolReserves } = useReadContract({
    address: CONTRACT_ADDRESSES.nftMarketplace[chainId],
    abi: nftMarketplaceABI,
    functionName: 'getPoolReserves',
    watch: true,
    enabled: isConnected
  })


  // 购买 NFT 的 Hook
  const { 
    writeContract: writeBuyContract, 
    data: buyHash, 
    isPending: isBuying, 
    error: buyError 
  } = useWriteContract();

  // 出售 NFT 的 Hook  
  const { 
    writeContract: writeSellContract, 
    data: sellHash, 
    isPending: isSelling, 
    error: sellError 
  } = useWriteContract();

  const { 
    writeContract: writeApproveContract, 
    data: approveHash, 
    isPending: approving, 
    error: approveError
  } = useWriteContract();

  const buyNFT = useCallback(async () => {
    if (!isConnected || !priceData) {
      // 处理未启用情况，例如 toast 提示或返回
      console.warn('Cannot buy: Not connected or no price data');
      return;
    }
    try{
      writeBuyContract({
      address: CONTRACT_ADDRESSES.nftMarketplace[chainId],
      abi: nftMarketplaceABI,
      functionName: 'buyNFT',
      value: priceData  || BigInt(0),  // BigInt 类型，确保已解析
      // args: [] 如果 buyNFT 无参数；如果有，添加 args: [...]
    });
  }catch(error){
    console.error('购买交易失败:', error);
  }
  }, [writeBuyContract, isConnected, priceData, chainId]);  // 依赖项


   // 重置哈希状态（防止卡住）
  //  useEffect(() => {
  //   if (buySuccess || buyError) {
  //     console.log('Transaction finalized:', buySuccess ? 'Success' : 'Error');
  //     setBuyHash(undefined);  // 清空 hash，停止监听
  //     setIsBuying(false)

  //   }
  // }, [buySuccess, buyError]);

  //检查授权状态（一次性授权所有 NFT）
  const { data: isApproved , refetch: refetchApproval} = useReadContract({
    address: CONTRACT_ADDRESSES.nftCollection[chainId],
    abi: nftCollectionABI,
    functionName: 'isApprovedForAll',
    args: [address, CONTRACT_ADDRESSES.nftMarketplace[chainId]],  // owner, operator
    enabled: isConnected && !!address,
    watch: true,  // 监听变化
  });

  // 监听授权交易状态
  useEffect(() => {
    if (approveHash) {
      console.log('授权交易哈希:', approveHash);
    }
  }, [approveHash]);

  // 卖出 NFT 交易（v2 风格）
  const sellNFT = useCallback(async () => {
    if (!isConnected || userNFTs.length === 0) {
      // 处理未启用情况
      console.warn('Cannot sell: Not connected or no NFTs');
      return;
    }
  
    const tokenId = userNFTs[0]?.tokenId || 0n;  // 假设卖出第一个 NFT

    if (!isApproved) {
      // 步骤1: 未授权，先执行授权
      try {
        writeApproveContract({
          address: CONTRACT_ADDRESSES.nftCollection[chainId],
          abi: nftCollectionABI,
          functionName: 'setApprovalForAll',  // 或 'approve' 如果逐个
          args: [CONTRACT_ADDRESSES.nftMarketplace[chainId], true],  // operator, approved
          chainId,
        });
        return;  // 等待授权确认后，用户可重新点击卖出
      } catch (error) {
        console.error('授权失败:', error);
        return;
      }
    }

    // 步骤2: 已授权，直接卖出
    try {
       writeSellContract({
        address: CONTRACT_ADDRESSES.nftMarketplace[chainId],
        abi: nftMarketplaceABI,
        functionName: 'sellNFT',
        args: [tokenId],  // 使用 BigInt(tokenId)
        chainId,
      });
    } catch (error) {
      console.error('卖出交易失败:', error);
    }
  }, [writeSellContract, isConnected, userNFTs, chainId, isApproved]);  // 依赖项
  
  // 分别监听购买和出售的交易哈希
  useEffect(() => {
    if (buyHash) {
      console.log('购买交易哈希:', buyHash);
      // 可以在这里添加购买成功后的逻辑
    }
  }, [buyHash]);

  const { 
    isLoading: isConfirming, 
    isSuccess: isBuySuccess, 
    isError: isBuyFailed,
    error: confirmationError
  } = useWaitForTransactionReceipt({
    hash: buyHash,
  });

  useEffect(() => {
    if (sellHash) {
      console.log('出售交易哈希:', sellHash);
      // 可以在这里添加出售成功后的逻辑
    }
  }, [sellHash]);

const { 
  isSuccess: isSellSuccess, 
  isError: isSellFailed,
} = useWaitForTransactionReceipt({
  hash: sellHash,
});

const {
    isSuccess: isApproveSuccess,
    isError: isApproveFailed,
  } = useWaitForTransactionReceipt({
    hash: approveHash,
  });

// 在授权交易成功后手动刷新
  useEffect(() => {
    if (isApproveSuccess) { // 假设这是授权交易的成功状态
      console.log('🔄 授权成功，重新获取授权状态');
      refetchApproval();
    }
  }, [isApproveSuccess, refetchApproval]);

   // 重置哈希状态（防止卡住）
  //  useEffect(() => {
  //   if (sellSuccess || sellError) {
  //     console.log('Transaction finalized:', sellSuccess ? 'Success' : 'Error');
  //     setSellHash(undefined);  // 清空 hash，停止监听

  //   }
  // }, [sellSuccess, sellError]);

  // 更新价格和储备数据
  useEffect(() => {
    if (priceData) {
      setCurrentPrice(ethers.formatEther(priceData))
    }
    if (reservesData) {
      setPoolReserves({
        eth: ethers.formatEther(reservesData[0]),
        nft: reservesData[1].toString()
      })
    }
  }, [priceData, reservesData])




  // 获取用户NFT
   // 1. 读取用户的NFT余额
   const { data: balance, refetch: refetchBalance } = useReadContract({
    address: CONTRACT_ADDRESSES.nftCollection[chainId],
    abi: nftCollectionABI,
    functionName: 'balanceOf',
    args: [address],
    enabled: isConnected && !!address,
  });
  // 监听购买和出售成功事件，触发重新获取
  useEffect(() => {
    if (isBuySuccess || isSellSuccess) {
      console.log('🔄 交易成功，重新获取余额和NFT数据');
      refetchBalance();
      refetchPoolReserves();
      refetchPrice();
    }
  }, [isBuySuccess, isSellSuccess, refetchBalance]);
  
   // 2. 准备批量读取的合约调用配置
   const nftReadsConfig = React.useMemo(() => {
    console.log('Balance for config:', balance); // 打印余额数据
    if (!balance || !address || parseInt(balance.toString()) === 0) {
      return []
    }
    
    const userBalance = parseInt(balance.toString())
    const reads = []
    
    for (let i = 0; i < userBalance; i++) {
      reads.push({
        address: CONTRACT_ADDRESSES.nftCollection[chainId],
        abi: nftCollectionABI,
        functionName: 'tokenOfOwnerByIndex',
        args: [address, i],
      })
    }
    return reads
  }, [balance, address, chainId])

  // 3. 批量读取所有NFT的tokenId
  const { data: nftData, isLoading: nftsLoading } = useContractReads({
    contracts: nftReadsConfig,
    enabled: nftReadsConfig.length > 0,
  })
  console.log("用户nft数据", nftData);
   // 4. 处理NFT数据
   useEffect(() => {
    console.log('isBuySuccess:', isBuySuccess, 'isSellSuccess:', isSellSuccess); // 打印 nftData 和 balance
    if (nftData && nftData.length > 0) {
      const validNFTs = nftData
        .filter(item => item.status == 'success')
        .map((item, index) => ({
          tokenId: item.result.toString(),
          index: index,
          name: `NFT #${item.result.toString()}`,
        }))
      console.log("用户nft", validNFTs);
      setUserNFTs(validNFTs)
      setLoadingNFTs(false)
    } else{
      setUserNFTs([])
      setLoadingNFTs(false)
    }
  }, [nftData, balance,isConnected])

  // 5. 当余额变化时设置加载状态
  useEffect(() => {
    if (balance && parseInt(balance.toString()) > 0) {
      setLoadingNFTs(true)
    }
  }, [balance])
    // 计算实际的购买状态
    const isActuallyBuying = isBuying

  if (!isConnected) {
    return (
      <div className="not-connected">
        <h2>请先连接钱包</h2>
        <p>连接您的钱包以开始交易NFT</p>
      </div>
    )
  }

  return (
    <div className="marketplace">
      <div className="marketplace-header">
        <h2>NFT 交易市场</h2>
        <p>基于自动做市商的即时NFT交易</p>
      </div>

      {/* 市场统计 */}
      <div className="market-stats">
        <div className="stat-card">
          <h3>当前价格</h3>
          <div className="stat-value">{currentPrice} ETH</div>
          <p>购买1个NFT所需费用</p>
        </div>
        
        <div className="stat-card">
          <h3>流动性池</h3>
          <div className="stat-value">{poolReserves.eth} ETH</div>
          <div className="stat-value">{poolReserves.nft} NFTs</div>
          <p>当前池子储备</p>
        </div>
        
        <div className="stat-card">
          <h3>我的NFT</h3>
          <div className="stat-value">{userNFTs.length} 个</div>
          <p>可出售的NFT数量</p>
        </div>
      </div>

      {/* 交易操作 */}
      <div className="trading-section">
        <div className="buy-section">
          <h3>购买 NFT</h3>
          <div className="price-info">
            <p>当前价格: <strong>{currentPrice} ETH</strong></p>
            <p>价格会根据供需自动调整</p>
          </div>
          <button 
            onClick={() => buyNFT?.()}
            disabled={!buyNFT || isBuying}
            className="buy-button"
          >
            {isBuying ? '购买中...' : `购买 1 NFT`}
          </button>
        </div>

        <div className="sell-section">
          <h3>出售 NFT</h3>
          {userNFTs.length > 0 ? (
            <div className="sell-content">
              <p>选择要出售的NFT：</p>
              <div className="nft-list">
                {userNFTs.map(nft => (
                  <div key={nft.tokenId} className="nft-item">
                    <span>NFT #{nft.tokenId}</span>
                    <button 
                      onClick={sellNFT}
                      disabled={!isApproved && approving || isSelling}  // 修复：禁用逻辑整合授权
                      className="sell-button"
                    >
                      { isSelling ? '出售中...' : !isApproved ? '需先授权' : '出售'}
                    </button>
                    {/* 新增：授权状态提示 */}
                    {!isApproved && <p style={{ fontSize: '0.8em', color: 'orange' }}>未授权 Marketplace 转移 NFT</p>}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="no-nfts">
              <p>您还没有可出售的NFT</p>
              <p>先购买一些NFT开始交易吧！</p>
            </div>
          )}
        </div>
      </div>

      {/* 交易信息 */}
      <div className="info-section">
        <h3>如何运作</h3>
        <div className="info-cards">
          <div className="info-card">
            <h4>🔄 自动定价</h4>
            <p>价格 = ETH储备 / NFT储备</p>
            <p>买入价格上涨，卖出价格下跌</p>
          </div>
          <div className="info-card">
            <h4>💰 即时交易</h4>
            <p>无需挂单等待买家</p>
            <p>直接与流动性池交易</p>
          </div>
          <div className="info-card">
            <h4>⚡ 低滑点</h4>
            <p>最大滑点限制: 10%</p>
            <p>交易手续费: 2%</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Marketplace
