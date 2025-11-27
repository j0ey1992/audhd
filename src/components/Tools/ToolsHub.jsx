import React, { useState } from 'react';
import ContractScanner from './ContractScanner/ContractScanner';
import WhaleTracker from './WhaleTracker/WhaleTracker';
import ApprovalManager from './ApprovalManager/ApprovalManager';
import MultiChart from './MultiChart/MultiChart';
import Portfolio from './Portfolio/Portfolio';
import TransactionDecoder from './TransactionDecoder/TransactionDecoder';

const tools = [
  {
    id: 'scanner',
    name: 'Contract Scanner',
    icon: '🔒',
    description: 'Deep security analysis for any smart contract',
    color: 'from-green-500 to-emerald-500',
    component: ContractScanner
  },
  {
    id: 'whale',
    name: 'Whale Tracker',
    icon: '🐋',
    description: 'Track large holders and their movements',
    color: 'from-blue-500 to-cyan-500',
    component: WhaleTracker
  },
  {
    id: 'approvals',
    name: 'Approval Manager',
    icon: '🔐',
    description: 'Review and revoke token approvals',
    color: 'from-red-500 to-orange-500',
    component: ApprovalManager
  },
  {
    id: 'charts',
    name: 'Multi-Chart',
    icon: '📊',
    description: 'Track multiple tokens simultaneously',
    color: 'from-purple-500 to-pink-500',
    component: MultiChart
  },
  {
    id: 'portfolio',
    name: 'Portfolio',
    icon: '💼',
    description: 'Complete portfolio analysis and tracking',
    color: 'from-yellow-500 to-orange-500',
    component: Portfolio
  },
  {
    id: 'decoder',
    name: 'TX Decoder',
    icon: '🔍',
    description: 'Decode and understand any transaction',
    color: 'from-indigo-500 to-violet-500',
    component: TransactionDecoder
  }
];

const ToolCard = ({ tool, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`p-4 rounded-xl border transition-all text-left w-full group ${
      isActive
        ? 'border-primary bg-primary/10 scale-[1.02]'
        : 'border-primary/20 bg-primary/5 hover:border-primary/40 hover:bg-primary/10'
    }`}
  >
    <div className="flex items-center gap-3">
      <div className={`w-12 h-12 rounded-xl bg-gradient-to-r ${tool.color} flex items-center justify-center text-2xl transition-transform group-hover:scale-110`}>
        {tool.icon}
      </div>
      <div>
        <h3 className="text-text font-semibold">{tool.name}</h3>
        <p className="text-text-secondary text-sm">{tool.description}</p>
      </div>
    </div>
  </button>
);

function ToolsHub() {
  const [activeTool, setActiveTool] = useState('scanner');
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const ActiveComponent = tools.find(t => t.id === activeTool)?.component || ContractScanner;
  const activeToolData = tools.find(t => t.id === activeTool);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-text mb-4">
            🧠 Web3 Tools
          </h1>
          <p className="text-text-secondary text-lg max-w-2xl mx-auto">
            Precision tools for the pattern-obsessed mind. Deep analysis, complete visibility, systematic security.
          </p>
        </div>

        {/* Mobile Tool Selector */}
        <div className="lg:hidden mb-6">
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="w-full p-4 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">{activeToolData?.icon}</span>
              <span className="text-text font-medium">{activeToolData?.name}</span>
            </div>
            <span className="text-text-secondary">{isMenuOpen ? '▲' : '▼'}</span>
          </button>

          {isMenuOpen && (
            <div className="mt-2 p-2 rounded-xl bg-surface border border-primary/20 space-y-2">
              {tools.map(tool => (
                <button
                  key={tool.id}
                  onClick={() => {
                    setActiveTool(tool.id);
                    setIsMenuOpen(false);
                  }}
                  className={`w-full p-3 rounded-lg flex items-center gap-3 transition-all ${
                    activeTool === tool.id
                      ? 'bg-primary/20 text-text'
                      : 'hover:bg-primary/10 text-text-secondary'
                  }`}
                >
                  <span className="text-xl">{tool.icon}</span>
                  <span>{tool.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Desktop Layout */}
        <div className="flex gap-6">
          {/* Sidebar - Desktop */}
          <div className="hidden lg:block w-72 flex-shrink-0">
            <div className="sticky top-24 space-y-3">
              {tools.map(tool => (
                <ToolCard
                  key={tool.id}
                  tool={tool}
                  isActive={activeTool === tool.id}
                  onClick={() => setActiveTool(tool.id)}
                />
              ))}

              {/* Quick Stats */}
              <div className="mt-6 p-4 rounded-xl bg-gradient-to-r from-primary/10 to-secondary/10 border border-primary/20">
                <h4 className="text-text font-medium mb-3">Quick Tips</h4>
                <ul className="space-y-2 text-sm text-text-secondary">
                  <li className="flex items-start gap-2">
                    <span className="text-primary">•</span>
                    <span>Always verify contracts before interacting</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary">•</span>
                    <span>Check approvals regularly for security</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary">•</span>
                    <span>Track whale movements for alpha</span>
                  </li>
                </ul>
              </div>

              {/* Neurodivergent Feature */}
              <div className="p-4 rounded-xl bg-surface border border-primary/10">
                <h4 className="text-text font-medium mb-2">🧠 Focus Mode</h4>
                <p className="text-text-secondary text-sm mb-3">
                  These tools are designed for deep analysis sessions. Take breaks when needed.
                </p>
                <div className="flex gap-2">
                  <button className="flex-1 py-2 rounded-lg bg-primary/10 text-primary text-sm hover:bg-primary/20 transition-all">
                    25min Focus
                  </button>
                  <button className="flex-1 py-2 rounded-lg bg-primary/10 text-primary text-sm hover:bg-primary/20 transition-all">
                    5min Break
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1 min-w-0">
            <ActiveComponent />
          </div>
        </div>
      </div>
    </div>
  );
}

export default ToolsHub;
