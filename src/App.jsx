// src/App.jsx
import React from 'react'
import { useAccount, useConnect, useDisconnect, useSwitchChain } from 'wagmi'
import { injected, metaMask } from 'wagmi/connectors'
import Marketplace from './pages/Marketplace'
import './App.css'

function App() {
  const { address, isConnected,chain } = useAccount()
  const { connect, connectors, isLoading: connectLoading } = useConnect()
  const { disconnect } = useDisconnect()
  const { switchChain } = useSwitchChain();

  return (
    <div className="App">
      <header className="app-header">
        <div className="header-content">
          <h1>🎨 NFT AMM 市场</h1>
          <div className="wallet-section">
            {!isConnected ? (
              <div className="connect-buttons">
                <button 
                  onClick={() => connect({ connector: metaMask() })}
                  disabled={connectLoading}
                  className="connect-btn"
                >
                  {connectLoading ? '连接中...' : '连接 MetaMask'}
                </button>
                <button 
                  onClick={() => connect({ connector: injected() })}
                  className="connect-btn secondary"
                >
                  其他钱包
                </button>
              </div>
            ) : (
              <div className="account-info">
                <span className="network-badge">
                  {chain?.name || '未知网络'}
                </span>
                <span className="account-address">
                  {address?.slice(0, 6)}...{address?.slice(-4)}
                </span>
                <button 
                  onClick={() => disconnect()}
                  className="disconnect-btn"
                >
                  断开连接
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="app-main">
        {isConnected ? (
          <Marketplace />
        ) : (
          <div className="welcome-section">
            <div className="welcome-content">
              <h2>欢迎来到 NFT AMM 市场</h2>
              <p>基于自动做市商机制的 NFT 交易平台</p>
              
              <div className="features-grid">
                <div className="feature-card">
                  <div className="feature-icon">🔄</div>
                  <h3>自动定价</h3>
                  <p>基于绑定曲线的智能定价机制，价格随供需自动调整</p>
                </div>
                
                <div className="feature-card">
                  <div className="feature-icon">💰</div>
                  <h3>即时交易</h3>
                  <p>无需挂单等待，直接与流动性池进行交易</p>
                </div>
                
                <div className="feature-card">
                  <div className="feature-icon">🔒</div>
                  <h3>安全可靠</h3>
                  <p>智能合约保障交易安全，资金安全有保障</p>
                </div>
              </div>

              <div className="cta-section">
                <p>连接钱包开始交易您的 NFT</p>
                <button 
                  onClick={() => connect({ connector: metaMask() })}
                  className="cta-button"
                >
                  开始交易
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="app-footer">
        <p>NFT AMM Marketplace - 基于自动做市商的 NFT 交易平台</p>
      </footer>
    </div>
  )
}

export default App