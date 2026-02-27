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
  const [showDisclaimer, setShowDisclaimer] = useState(true) // 免责声明弹窗

  const toxicHerbs = ["附子", "半夏", "细辛", "甘遂", "大戟", "芫花", "乌头", "天南星", "巴豆", "商陆", "牵牛子"]
  const specialHerbs = ["附子", "乌头", "麻黄", "石膏", "大黄", "芒硝"]

  // 智能加减建议匹配逻辑 - 优化版本
  const getSmartModifications = (formula, userSymptoms) => {
    if (!formula?.modifications || !userSymptoms?.length) return []
    
    const matched = []
    const symptoms = userSymptoms.map(s => s.toLowerCase())
    
    formula.modifications.forEach(mod => {
      const condition = mod.condition.toLowerCase()
      
      // 更智能的匹配算法
      const isMatch = symptoms.some(symptom => {
        // 直接包含匹配
        if (condition.includes(symptom)) return true
        
        // 关键词变体匹配
        const symptomVariants = {
          '口渴': ['渴', '口干', '舌燥'],
          '发热': ['热', '发烧', '身热'],
          '恶寒': ['寒', '怕冷', '畏寒'],
          '汗出': ['汗', '出汗', '自汗'],
          '头痛': ['头疼', '头胀'],
          '腹痛': ['肚子疼', '腹疼', '腹中痛'],
          '心悸': ['心慌', '心跳', '怔忡'],
          '小便不利': ['尿少', '尿不利', '小便少'],
          '咳嗽': ['咳', '嗽'],
          '呕吐': ['呕', '吐', '恶心'],
          '下利': ['腹泻', '泄泻', '拉肚子'],
          '便秘': ['大便干', '便难', '便结'],
          '胸满': ['胸闷', '胸胀', '胸中满'],
          '胁下痞硬': ['胁痛', '胁胀', '两胁不适'],
          '项背强痛': ['项强', '背痛', '颈项强'],
          '手足厥冷': ['四肢冷', '手脚冷', '厥冷'],
          '脉微': ['脉弱', '脉细', '脉沉微']
        }
        
        // 检查症状及其变体
        const variants = symptomVariants[symptom] || []
        const allTerms = [symptom, ...variants]
        
        return allTerms.some(term => condition.includes(term))
      })
      
      if (isMatch) {
        matched.push({
          ...mod,
          matchedSymptoms: symptoms.filter(s => {
            const variants = {
              '口渴': ['渴', '口干', '舌燥'],
              '发热': ['热', '发烧', '身热'],
              '恶寒': ['寒', '怕冷', '畏寒'],
              '汗出': ['汗', '出汗', '自汗'],
              '头痛': ['头疼', '头胀'],
              '腹痛': ['肚子疼', '腹疼', '腹中痛'],
              '心悸': ['心慌', '心跳', '怔忡'],
              '小便不利': ['尿少', '尿不利', '小便少'],
              '咳嗽': ['咳', '嗽'],
              '呕吐': ['呕', '吐', '恶心'],
              '下利': ['腹泻', '泄泻', '拉肚子'],
              '便秘': ['大便干', '便难', '便结'],
              '胸满': ['胸闷', '胸胀', '胸中满'],
              '胁下痞硬': ['胁痛', '胁胀', '两胁不适'],
              '项背强痛': ['项强', '背痛', '颈项强'],
              '手足厥冷': ['四肢冷', '手脚冷', '厥冷'],
              '脉微': ['脉弱', '脉细', '脉沉微']
            }[s] || []
            const allTerms = [s, ...variants]
            return allTerms.some(term => condition.includes(term))
          })
        })
      }
    })
    
    return matched
  }

  // 格式化加减建议显示
  const formatModificationText = (mod) => {
    const addText = mod.add_herbs?.map(h => `加${h.herb} ${h.amount}`).join('、') || ''
    const removeText = mod.remove_herbs?.map(h => `去${h}`).join('、') || ''
    
    if (addText && removeText) return `${removeText}，${addText}`
    if (addText) return addText
    if (removeText) return removeText
    return '无加减'
  }

  useEffect(() => {
    const hasAccepted = localStorage.getItem('shanghan_disclaimer_accepted')
    if (hasAccepted) {
      setShowDisclaimer(false)
    }
  }, [])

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
  const MERIDIANS = ['六经', '太阳病', '阳明病', '少阳病', '太阴病', '少阴病', '厥阴病', '杂病']
  const MERIDIAN_COLORS = {
    '六经': '#FAF8F5',
    太阳病: '#E0F2F1',
    阳明病: '#FFEBEE',
    少阳病: '#F1F8E9',
    太阴病: '#FFF8E1',
    少阴病: '#F3E5F5',
    厥阴病: '#FFF3E0',
    杂病: '#E8EAF6'
  }

  return (
    <>
      {showDisclaimer && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999
        }}>
          <div style={{
            background: '#fff',
            borderRadius: 12,
            padding: 28,
            maxWidth: 420,
            width: '90%',
            boxShadow: '0 8px 32px rgba(0,0,0,0.3)'
          }}>
            <h2 style={{
              margin: '0 0 16px 0',
              fontSize: 20,
              color: '#B71C1C',
              textAlign: 'center',
              fontFamily: '"Noto Serif SC", serif'
            }}>
              ⚠️ 重要免责声明
            </h2>
            <div style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: '#333',
              marginBottom: 20
            }}>
              本 APP 所有数据源自《伤寒论》及公开文献，仅供中医学习与学术研究参考，<strong style={{ color: '#B71C1C' }}>绝不能替代专业医生的诊断与治疗</strong>。方剂中的药物剂量因人而异，且部分药物具有毒性。<strong style={{ color: '#B71C1C' }}>请勿自行抓药服用，务必在执业中医师指导下使用！</strong>
            </div>
            <button
              onClick={() => {
                localStorage.setItem('shanghan_disclaimer_accepted', 'true')
                setShowDisclaimer(false)
              }}
              style={{
                width: '100%',
                padding: '14px 20px',
                background: '#364F6B',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                fontSize: 15,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              我已了解，仅做学习参考
            </button>
          </div>
        </div>
      )}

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
                {(selected.ingredients || []).map((it, i) => {
                  const isToxic = toxicHerbs.includes(it.herb)
                  const isSpecial = specialHerbs.includes(it.herb)
                  return (
                    <div 
                      key={i} 
                      className="ingredient-item"
                      style={isToxic ? { 
                        borderLeft: '3px solid #B71C1C', 
                        background: '#FFEBEE',
                        paddingLeft: 8
                      } : {}}
                    >
                      <div className="ingredient-name">
                        {it.herb}
                        {isToxic && <span style={{ 
                          color: '#B71C1C', 
                          fontSize: 11, 
                          marginLeft: 6,
                          fontWeight: 600
                        }}>⚠️ 有小毒</span>}
                        {isSpecial && !isToxic && <span style={{ 
                          color: '#1565C0', 
                          fontSize: 11, 
                          marginLeft: 6 
                        }}>ℹ️ 需特殊煎煮</span>}
                      </div>
                      <div className="ingredient-amount">{it.amount}</div>
                    </div>
                  )
                })}
              </div>

              {(() => {
                const formulaToxicHerbs = (selected.ingredients || [])
                  .map(it => it.herb)
                  .filter(h => toxicHerbs.includes(h))
                if (formulaToxicHerbs.length > 0) {
                  return (
                    <div style={{
                      marginTop: 16,
                      padding: 14,
                      background: '#FFEBEE',
                      border: '1px solid #EF9A9A',
                      borderRadius: 8
                    }}>
                      <div style={{
                        fontSize: 13,
                        fontWeight: 600,
                        color: '#B71C1C',
                        marginBottom: 6
                      }}>
                        ⚠️ 安全警示
                      </div>
                      <div style={{
                        fontSize: 13,
                        color: '#B71C1C',
                        lineHeight: 1.6
                      }}>
                        本方含有 <strong>{formulaToxicHerbs.join('、')}</strong> 等有毒/特殊药物，<strong>必须严格遵医嘱炮制和煎煮</strong>，切勿自行盲目使用！
                      </div>
                    </div>
                  )
                }
                return null
              })()}
              
              {/* 智能加减建议 */}
              {(() => {
                const smartMods = getSmartModifications(selected, selectedSymptoms)
                
                if (smartMods.length === 0) {
                  return (
                    <div style={{ marginTop: 20 }}>
                      <div className="section-title" style={{ 
                        color: '#666', 
                        fontWeight: 500,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8
                      }}>
                        💡 智能加减建议
                      </div>
                      <div style={{
                        marginTop: 12,
                        padding: '12px 16px',
                        background: '#F5F5F5',
                        borderLeft: '4px solid #999',
                        borderRadius: 6,
                        color: '#666',
                        fontSize: 14
                      }}>
                        当前症状暂无经典加减建议，建议使用原方。
                      </div>
                    </div>
                  )
                }
                
                return (
                  <div style={{ marginTop: 20 }}>
                    <div className="section-title" style={{ 
                      color: '#2E7D32', 
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8
                    }}>
                      💡 智能加减建议
                    </div>
                    <div style={{ marginTop: 12 }}>
                      {smartMods.map((mod, idx) => (
                        <div key={idx} style={{
                          background: '#F1F8E9',
                          borderLeft: '4px solid #4CAF50',
                          padding: '12px 16px',
                          marginBottom: 8,
                          borderRadius: 6,
                          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                        }}>
                          <div style={{
                            fontWeight: 600,
                            color: '#2E7D32',
                            marginBottom: 4,
                            fontSize: 14
                          }}>
                            若见【{mod.matchedSymptoms.join('、')}】
                          </div>
                          <div style={{
                            fontWeight: 600,
                            color: '#1976D2',
                            marginBottom: 6,
                            fontSize: 15
                          }}>
                            建议：{formatModificationText(mod)}
                          </div>
                          <div style={{
                            fontStyle: 'italic',
                            color: '#666',
                            fontSize: 13,
                            marginBottom: 2
                          }}>
                            理由：{mod.reason}
                          </div>
                          <div style={{
                            fontSize: 11,
                            color: '#888',
                            fontStyle: 'italic'
                          }}>
                            来源：{mod.source}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })()}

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
    </>
  )
}

export default App
