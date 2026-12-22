/** @file Generates docs/mpd.dot (physical data model) from the Sequelize models. Render with: dot -Tpng docs/mpd.dot -o docs/modele-physique-donnees.png */
const { Sequelize } = require('sequelize');
const { initModels } = require('../src/models');
const s = new Sequelize('db', 'u', 'p', { dialect: 'mysql', define: { underscored: true } });
const models = initModels(s);
const order = ['Role','User','Theme','Course','Lesson','Order','OrderItem','UserLesson','CourseValidation','Certification'];
const type = (a) => (a.type.values ? `ENUM(${a.type.values.join(',')})` : a.type.toSql());
let dot = `digraph MPD { graph [rankdir=LR, splines=true, nodesep=0.5, ranksep=1.4, fontname="Helvetica", label="Knowledge Learning — Modèle physique de données (MySQL)\\nPK = clé primaire · FK = clé étrangère · UQ = unique · audit : created_by / updated_by → users.id", labelloc=t, fontsize=20, bgcolor="white"];
node [shape=plaintext, fontname="Helvetica", fontsize=11]; edge [color="#00497c", arrowhead=crow, arrowtail=tee, dir=both, penwidth=1.3];\n`;
for (const n of order) {
  const M = models[n]; const t = M.getTableName();
  const fks = {}; Object.values(M.associations).filter(a=>a.associationType==='BelongsTo' && !['creator','updater'].includes(a.as)).forEach(a=>fks[a.foreignKey]=a.target.getTableName());
  let rows = '';
  for (const [k,a] of Object.entries(M.rawAttributes)) {
    const col = a.field || k;
    const tags = [a.primaryKey?'PK':'', fks[k]?'FK':'', a.unique?'UQ':''].filter(Boolean).join(' ');
    const audit = /^(created|updated)_(at|by)$/.test(col);
    const color = audit ? '#8a94a3' : '#384050';
    const nn = a.allowNull === false || a.primaryKey ? ' NN' : '';
    rows += `<tr><td align="left" port="${col}"><font color="${color}">${a.primaryKey?'<b>':''}${col}${a.primaryKey?'</b>':''}</font></td><td align="left"><font color="${color}">${type(a).replace(/ UNSIGNED/,' UNS.')}${nn}</font></td><td align="left">${tags ? `<font color="#cd2c2e">${tags}</font>` : " "}</td></tr>`;
  }
  dot += `${t} [label=<<table border="1" cellborder="0" cellspacing="0" cellpadding="4" color="#00497c"><tr><td colspan="3" bgcolor="#0074c7"><font color="white"><b>${t}</b></font></td></tr>${rows}</table>>];\n`;
}
for (const n of order) {
  const M = models[n];
  Object.values(M.associations).filter(a=>a.associationType==='BelongsTo' && !['creator','updater'].includes(a.as))
    .forEach(a=>{ dot += `${a.target.getTableName()}:id:e -> ${M.getTableName()}:${M.rawAttributes[a.foreignKey].field}:w;\n`; });
}
dot += '}\n';
process.stdout.write(dot);
