# XML 测试样本

全部是合成的数电票 XML，主体统一写「某某」，不含真实公司名、税号、人名或发票号码。

## 重新生成

```bash
node test/fixtures/build-fixtures.mjs
```

`gbk-source.xml` 是 UTF-8 源；`gbk-encoded.xml` 是把声明改成 GBK 后按 GBK 编码的二进制副本，测试读取后者。重新生成后需要再转一次：

```bash
python -c "
from pathlib import Path
p = Path('test/fixtures/xml/gbk-source.xml')
text = p.read_text(encoding='utf-8').replace('encoding=\"UTF-8\"', 'encoding=\"GBK\"')
p.with_name('gbk-encoded.xml').write_bytes(text.encode('gbk'))
"
```

## 样本

| 文件 | 覆盖 |
| --- | --- |
| digital-general.xml | 普票、两条明细、蓝字、标签、备注 |
| digital-special.xml | 增值税专用发票 |
| red-invoice.xml | 红字、负金额、大写绝对值互校 |
| railway.xml | 铁路电子客票 + SpecificInformation |
| flight.xml | 航空行程单 + SpecificInformation |
| toll.xml | 通行费 + SpecificInformation |
| tax-exempt.xml | 不征税税率、税额 0 |
| no-buyer.xml | 个人票、无购买方 |
| namespaced.xml | 命名空间前缀 |
| gbk-encoded.xml | GBK 声明与编码 |
| gbk-source.xml | 上一项的 UTF-8 源，不参与解析测试 |