// src/wagmi.config.js
import { createConfig } from 'wagmi'
import { http } from 'viem';
import {sepolia} from 'wagmi/chains'
import { injected, metaMask, walletConnect } from 'wagmi/connectors'

// 配置支持的链
const chains = [sepolia]

// 项目元数据
const projectId = 'fb81a6cf26f072d7990838da7cf6f7ce' // 从 https://cloud.walletconnect.com 获取

export const config = createConfig({
  autoConnect: true,
  connectors: [
    // injected(),
    metaMask(),
    walletConnect({ projectId }),
  ],
  chains,
  transports: {
    [sepolia.id]: http('https://sepolia.infura.io/v3/f6922080b67c4b7795e212af5b69368a'),
  },
})

// 合约地址配置 - 根据你的实际部署修改
export const CONTRACT_ADDRESSES = {
  nftMarketplace: {
    [sepolia.id]: "0xd9428c8Dc4E64b1A94Ac5269Ca5Ccf5C025E87A4",
  },
  nftCollection: {
    [sepolia.id]: "0x8C1BC61D2393251f941cF742679CE8950199ba0C", 
  }
}

// 默认链配置
export const DEFAULT_CHAIN = sepolia