import { useEffect, useState } from 'react'
import { normalizeTokensAndExplain } from './symptomDict'
import './App.css'

function App() {
  const [formulas, setFormulas] = useState([]) // 原始数据
  const [selected, setSelected] = useState(null) // 当前选中
  const [visible, setVisible] = useState([]) // 列表可见数据：{ f, matchedCount }
  const [query, setQuery] = useState('') // 输入框内容
  const [notice, setNotice] = useState('') // 顶部提示
  const [meridian, setMeridian] = useState('六经') // 六经筛选
  const [modernDiseaseTags, setModernDiseaseTags] = useState([]) // 动态生成的现代病标签
  const [showPrescriptionModal, setShowPrescriptionModal] = useState(false) // 抓药单弹窗

  const SYMPTOM_TAGS = [
    '发热',
    '恶寒',
    '无汗',
    '有汗',
    '头痛',
    '项背强痛',
    '口苦',
    '咽干',
    '目眩',
    '口渴',
    '咳嗽',
    '呕吐',
    '下利',
    '便秘'
  ]

  const labelMeridian = (f) => {
    const id = String(f.clause_id || '')
    const src = String(f.source_text || '')
    const name = String(f.formula_name || '')
    if (id.startsWith('Taiyang')) return '太阳病'
    if (id.startsWith('Yangming')) return '阳明病'
    if (id.startsWith('Shaoyang')) return '少阳病'
    if (id.startsWith('Taiyin')) return '太阴病'
    if (id.startsWith('Shaoyin')) return '少阴病'
    if (id.startsWith('Jueyin')) return '厥阴病'
    const mapByName = {
      // 太阳
      '麻黄汤': '太阳病',
      '桂枝汤': '太阳病',
      '桂枝加葛根汤': '太阳病',
      '桂枝加厚朴杏子汤': '太阳病',
      '桂枝去芍药汤': '太阳病',
      '桂枝去芍药加附子汤': '太阳病',
      '桂枝麻黄各半汤': '太阳病',
      '桂枝二麻黄一汤': '太阳病',
      '大青龙汤': '太阳病',
      '小青龙汤': '太阳病',
      '葛根汤': '太阳病',
      // 阳明
      '白虎汤': '阳明病',
      '白虎加人参汤': '阳明病',
      '调胃承气汤': '阳明病',
      '小承气汤': '阳明病',
      '大承气汤': '阳明病',
      '桃核承气汤': '阳明病',
      // 少阳
      '小柴胡汤': '少阳病',
      '大柴胡汤': '少阳病',
      '柴胡桂枝汤': '少阳病',
      '黄芩汤': '少阳病',
      '黄芩加半夏生姜汤': '少阳病',
      // 太阴
      '理中汤': '太阴病',
      '理中丸': '太阴病',
      // 少阴
      '四逆汤': '少阴病',
      '通脉四逆汤': '少阴病',
      '四逆加人参汤': '少阴病',
      '白通汤': '少阴病',
      '白通加猪胆汁汤': '少阴病',
      // 厥阴
      '吴茱萸汤': '厥阴病',
      // 合病（默认归入太阳-阳明合病）
      '葛根芩连汤': '太阳阳明合病'
    }
    if (mapByName[name]) return mapByName[name]
    if (src.includes('太阳') && src.includes('阳明')) return '太阳阳明合病'
    if (src.includes('太阳')) return '太阳病'
    if (src.includes('阳明')) return '阳明病'
    if (src.includes('少阳')) return '少阳病'
    if (src.includes('太阴')) return '太阴病'
    if (src.includes('少阴')) return '少阴病'
    if (src.includes('厥阴')) return '厥阴病'
    return '变证'
  }

  const getMeridian = (f) => {
    const m = f.six_meridians || '变证'
    // console.log('getMeridian:', f.formula_name, '->', m)
    return m
  }

  const isMeridianMatch = (f, current) => {
    if (current === '六经') return true
    const label = getMeridian(f)
    if (label === current) return true
    const base = current.replace('病', '')
    const result = label.includes(base)
    // console.log('isMeridianMatch:', f.formula_name, 'label:', label, 'current:', current, 'base:', base, 'result:', result)
    return result
  }


  const parseQuery = (text) =>
    text
      .split(/[，,、;；\s]+/)
      .map((s) => s.trim())
      .filter(Boolean)

  const selectedSymptoms = parseQuery(query).filter(Boolean)

  useEffect(() => {
    fetch('/data/shanghan_sample.json')
      .then((res) => res.json())
      .then((data) => {
        console.log('加载到的方剂数据:', data)
        console.log('第一条数据的 six_meridians:', data[0]?.six_meridians)
        setFormulas(data)
        setVisible(data.map((f) => ({ f, score: 0 })))
        
        // 动态计算出现频率最高的现代病标签
        const diseaseCount = {}
        data.forEach(f => {
          const diseases = f.modern_diseases || []
          diseases.forEach(d => {
            diseaseCount[d] = (diseaseCount[d] || 0) + 1
          })
        })
        // 按出现频率排序，取前15个
        const sortedDiseases = Object.entries(diseaseCount)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 15)
          .map(([disease]) => disease)
        setModernDiseaseTags(sortedDiseases)
        console.log('现代病标签:', sortedDiseases)
      })
      .catch((err) => {
        console.error('读取数据失败:', err)
        setFormulas([])
        setVisible([])
      })
  }, [])

 

  const applySearch = (tokens, currentMeridian, extraNotice = '') => {
    const m = currentMeridian !== undefined ? currentMeridian : meridian
    console.log('applySearch - meridian:', m, 'tokens:', tokens)
    if (tokens.length === 0) {
      const base = formulas.filter((f) => isMeridianMatch(f, m))
      console.log('applySearch - filtered count:', base.length, 'first formula:', base[0]?.formula_name, 'six_meridians:', base[0]?.six_meridians)
      setVisible(base.map((f) => ({ f, score: 0 })))
      setSelected(null)
      setNotice(extraNotice || '')
      return { matched: [], maxScore: 0 }
    }
    const pool = formulas.filter((f) => isMeridianMatch(f, m))
    const matched = pool
      .map((f) => {
        // 双轨评分机制
        // 轨道A：症状关键词匹配 (+10分)
        // 轨道B：现代病名匹配 (+20分)
        const score = tokens.reduce((acc, t) => {
          const kw = (f.symptom_keywords || []).some((k) => k.includes(t)) ? 10 : 0
          const src = (f.source_text || '').includes(t) ? 5 : 0
          const modernDisease = (f.modern_diseases || []).some((d) => d.includes(t)) ? 20 : 0
          return acc + kw + src + modernDisease
        }, 0)
        return { f, score }
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)

    setVisible(matched)
    if (matched.length === 0) {
      const tip = '未找到完全匹配的药方，建议咨询医生'
      setNotice(extraNotice ? `${extraNotice}；${tip}` : tip)
      setSelected(null)
    } else {
      const maxScore = matched[0].score
      const tip = `找到 ${matched.length} 个匹配结果（最高得分 ${maxScore} 分）`
      setNotice(extraNotice ? `${extraNotice}；${tip}` : tip)
      setSelected(matched[0].f)
      return { matched, maxScore }
    }
  }

  const handleSearch = () => {
    const { tokens, replacedPairs } = normalizeTokensAndExplain(query)
    const explain =
      replacedPairs.length > 0
        ? `已智能识别您的症状：${replacedPairs
            .slice(0, 6)
            .map(([a, b]) => `‘${a}’视为‘${b}’`)
            .join('，')}…`
        : ''
    applySearch(tokens, undefined, explain)
  }

  const handleReset = () => {
    setQuery('')
    setMeridian('六经')
    setVisible(formulas.map((f) => ({ f, score: 0 })))
    setSelected(null)
    setNotice('')
  }

  const toggleTag = (tag) => {
    const tokens = parseQuery(query)
    const exists = tokens.includes(tag)
    const next = exists ? tokens.filter((t) => t !== tag) : [...tokens, tag]
    setQuery(next.join('，'))
    applySearch(next, undefined, '')
  }

  const tagActive = (tag) => parseQuery(query).includes(tag)

  const scoreLabel = (score) => (score > 0 ? `匹配度：${score} 分` : '')
  const MERIDIANS = ['六经', '太阳病', '阳明病', '少阳病', '太阴病', '少阴病', '厥阴病']
  const MERIDIAN_COLORS = {
    '六经': '#FAF8F5',
    太阳病: '#E0F2F1',
    阳明病: '#FFEBEE',
    少阳病: '#F1F8E9',
    太阴病: '#FFF8E1',
    少阴病: '#F3E5F5',
    厥阴病: '#FFF3E0'
  }

  return (
    <div className="app-container">
      <h1 className="app-title">伤寒论智能辨证</h1>

      <div className="search-container">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSearch()
          }}
          placeholder="请输入您的症状（如：发热、无汗、头痛...）"
          className="search-input"
        />
        <button onClick={handleSearch} className="search-button">
          开始辨证
        </button>
        <button onClick={handleReset} className="reset-button">
          重置
        </button>
      </div>

      {selectedSymptoms.length > 0 && (
        <div style={{ 
          display: 'flex', 
          flexWrap: 'wrap', 
          gap: 8, 
          marginBottom: 16,
          padding: '10px 12px',
          background: '#fafafa',
          borderRadius: 8,
          border: '1px dashed #ccc'
        }}>
          <span style={{ fontSize: 13, color: '#666', marginRight: 4, alignSelf: 'center' }}>当前已选症状：</span>
          {selectedSymptoms.map((tag) => (
            <span
              key={tag}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '4px 8px',
                borderRadius: 12,
                background: '#e6f4ff',
                border: '1px solid #91caff',
                color: '#1677ff',
                fontSize: 13,
                cursor: 'pointer'
              }}
              onClick={() => toggleTag(tag)}
              title="点击移除该症状"
            >
              {tag}
              <span style={{ marginLeft: 4, fontSize: 11 }}>✕</span>
            </span>
          ))}
        </div>
      )}

      <div className="meridian-section">
        {MERIDIANS.map((m) => {
          const isSelected = meridian === m
          return (
            <button
              key={m}
              onClick={() => {
                console.log('当前选中的六经:', m)
                setMeridian(m)
                const tokens = parseQuery(query)
                applySearch(tokens, m)
              }}
              className={`meridian-button ${isSelected ? 'selected' : ''}`}
              style={{
                background: MERIDIAN_COLORS[m],
                borderColor: isSelected ? '#364F6B' : '#D4C5B0'
              }}
              title={`筛选：${m}`}
            >
              {m}
            </button>
          )
        })}
      </div>

      <div className="tag-section">
        <span className="tag-label">当前症状：</span>
        {SYMPTOM_TAGS.map((tag) => (
          <button
            key={tag}
            onClick={() => toggleTag(tag)}
            className="tag-button"
            style={{
              borderColor: tagActive(tag) ? '#364F6B' : '#D4C5B0',
              background: tagActive(tag) ? '#E8F4F8' : '#FFFFFF',
              color: tagActive(tag) ? '#364F6B' : '#2C2C2C'
            }}
            title={tagActive(tag) ? '再次点击移除该症状' : '点击添加该症状'}
          >
            {tag}
          </button>
        ))}
      </div>

      <div className="tag-section">
        <span className="tag-label">🏥 现代病：</span>
        {modernDiseaseTags.map((tag) => (
          <button
            key={tag}
            onClick={() => toggleTag(tag)}
            className="tag-button"
            style={{
              borderColor: tagActive(tag) ? '#52c41a' : '#D4C5B0',
              background: tagActive(tag) ? '#F6FFED' : '#FFFFFF',
              color: tagActive(tag) ? '#389E0D' : '#2C2C2C',
              fontSize: 13
            }}
            title={tagActive(tag) ? '再次点击移除该病名' : '点击添加该病名'}
          >
            {tag}
          </button>
        ))}
      </div>

      {notice && (
        <div className="notice-box">
          {notice}
        </div>
      )}

      <section className="content-section">
        <div className="formula-list">
          <h2>方剂列表</h2>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {visible.map(({ f, score }, idx) => (
              <li
                key={`${f.formula_name}-${idx}`}
                onClick={() => setSelected(f)}
                className={`formula-item ${selected && selected.formula_name === f.formula_name ? 'selected' : ''}`}
                title="点击查看详情"
              >
                <span className="formula-name">
                  {f.formula_name}
                  <span className="formula-meridian">{getMeridian(f)}</span>
                </span>
                {score > 0 && (
                  <span className="formula-score">{scoreLabel(score)}</span>
                )}
              </li>
            ))}
            {visible.length === 0 && <li className="no-selection">暂无数据或正在加载…</li>}
          </ul>
        </div>

        <div className="detail-panel">
          <h2>详情</h2>
          {visible.length === 0 && (
            <div className="no-selection">
              未找到完全匹配的经方。可能您的症状比较复杂，建议咨询专业中医师。
            </div>
          )}
          {visible.length > 0 && !selected && <div className="no-selection">请选择左侧的一个方剂查看详情</div>}
          {selected && (
            <div>
              <h3 className="detail-title">
                {selected.formula_name}
                <span 
                  className="detail-meridian"
                  style={{ background: MERIDIAN_COLORS[selected.six_meridians] || '#FAF8F5' }}
                >
                  {selected.six_meridians}
                </span>
              </h3>
              <div className="source-text">
                {selected.source_text}
              </div>
              
              <div className="section-title">组成</div>
              <div className="ingredients-list">
                {(selected.ingredients || []).map((it, i) => (
                  <div key={i} className="ingredient-item">
                    <div className="ingredient-name">{it.herb}</div>
                    <div className="ingredient-amount">{it.amount}</div>
                  </div>
                ))}
              </div>
              
              <div className="section-title">煎服法</div>
              <div className="decoction-method">{selected.decoction_method}</div>
              
              {selected.modern_diseases && selected.modern_diseases.length > 0 && (
                <div className="modern-diseases" style={{ marginTop: 16 }}>
                  <span className="modern-diseases-title">🏥 现代临床应用：</span>
                  <div style={{ marginTop: 8 }}>
                    常用于治疗：{selected.modern_diseases.join('、')}
                  </div>
                </div>
              )}

              <button 
                onClick={() => setShowPrescriptionModal(true)}
                style={{
                  marginTop: 24,
                  width: '100%',
                  padding: '14px 20px',
                  background: '#364F6B',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 15,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8
                }}
              >
                📄 生成抓药单
              </button>
            </div>
          )}
        </div>
      </section>

      {showPrescriptionModal && selected && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}
          onClick={() => setShowPrescriptionModal(false)}
        >
          <div 
            style={{
              background: '#fff',
              borderRadius: 12,
              padding: 24,
              maxWidth: 400,
              width: '90%',
              boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ 
              margin: '0 0 16px 0', 
              fontSize: 20, 
              color: '#364F6B',
              textAlign: 'center',
              fontFamily: '"Noto Serif SC", serif'
            }}>
              {selected.formula_name}
            </h3>
            <div style={{
              background: '#FDFBF7',
              border: '1px solid #E8E2D9',
              borderRadius: 8,
              padding: 16,
              marginBottom: 16,
              maxHeight: 300,
              overflow: 'auto'
            }}>
              {(selected.ingredients || []).map((it, i) => (
                <div key={i} style={{
                  padding: '8px 0',
                  borderBottom: i < (selected.ingredients?.length || 0) - 1 ? '1px dashed #E8E2D9' : 'none',
                  fontSize: 15
                }}>
                  {it.herb} - {it.amount}
                </div>
              ))}
            </div>
            <div style={{
              textAlign: 'center',
              fontSize: 12,
              color: '#888',
              marginBottom: 16,
              fontStyle: 'italic'
            }}>
              仅供参考，请医师审核
            </div>
            <button 
              onClick={() => {
                const text = `${selected.formula_name}\n${(selected.ingredients || []).map(it => `${it.herb} ${it.amount}`).join('\n')}\n\n仅供参考，请医师审核`
                navigator.clipboard.writeText(text)
                alert('已复制到剪贴板！')
              }}
              style={{
                width: '100%',
                padding: '12px 20px',
                background: '#B22222',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                fontSize: 14,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              📋 复制文本
            </button>
            <button 
              onClick={() => setShowPrescriptionModal(false)}
              style={{
                width: '100%',
                padding: '10px 20px',
                marginTop: 10,
                background: '#FAF8F5',
                color: '#666',
                border: '1px solid #D4C5B0',
                borderRadius: 8,
                fontSize: 14,
                cursor: 'pointer'
              }}
            >
              关闭
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
