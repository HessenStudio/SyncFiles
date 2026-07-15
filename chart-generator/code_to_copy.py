import numpy as np
import matplotlib.pyplot as plt
from math import pi

# 數據
categories = ['Economic Freedom', 'Social Progress', 'Gun Rights', 
              'Environmental Protection', 'Foreign Policy Cooperation', 'Healthcare & Welfare']
conservative = [8, 2, 9, 3, 4, 3]
liberal = [4, 8, 3, 8, 8, 9]

# 計算角度
N = len(categories)
angles = [n / float(N) * 2 * pi for n in range(N)]
angles += angles[:1]  # 閉合圖形

# 初始化雷達圖
fig, ax = plt.subplots(figsize=(6, 6), subplot_kw=dict(polar=True))

# 保守派數據
conservative += conservative[:1]  # 閉合數據
ax.plot(angles, conservative, linewidth=2, linestyle='solid', label='Conservatives')
ax.fill(angles, conservative, 'b', alpha=0.2)

# 自由派數據
liberal += liberal[:1]  # 閉合數據
ax.plot(angles, liberal, linewidth=2, linestyle='solid', label='Liberals')
ax.fill(angles, liberal, 'r', alpha=0.2)

# 添加標籤
ax.set_xticks(angles[:-1])
ax.set_xticklabels(categories)

# 设置径向轴的范围以增加边距
ax.set_ylim(0, 10)

# 添加圖例和標題
plt.title('Conservatives vs. Liberals: Political Stances', size=20, color='black', y=1.1)
plt.legend(loc='upper right', bbox_to_anchor=(1.1, 1.1))

# 显示图表
plt.show()
