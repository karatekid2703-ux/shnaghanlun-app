import fs from 'fs'

const raw = fs.readFileSync('./web/public/data/shanghan_sample.json', 'utf-8')
const data = JSON.parse(raw.replace(/^\uFEFF/, ''))

console.log('总方剂数:', data.length)

const counts = data.map(f => ({
  name: f.formula_name,
  count: (f.modern_diseases || []).length,
  diseases: f.modern_diseases || []
}))

const totalCount = counts.reduce((a, b) => a + b.count, 0)
console.log('平均疾病数:', (totalCount / data.length).toFixed(1))

console.log('\n疾病数量最多的前10个方剂:')
counts.sort((a, b) => b.count - a.count).slice(0, 10).forEach(x => {
  console.log(`  ${x.name}: ${x.count}个 - ${x.diseases.join(', ')}`)
})

// 统计所有出现过的疾病及频率
const diseaseFreq = {}
data.forEach(f => {
  (f.modern_diseases || []).forEach(d => {
    diseaseFreq[d] = (diseaseFreq[d] || 0) + 1
  })
})

console.log('\n所有出现过的疾病(按频率排序):')
Object.entries(diseaseFreq).sort((a, b) => b[1] - a[1]).forEach(([disease, count]) => {
  console.log(`  ${disease}: ${count}次`)
})
