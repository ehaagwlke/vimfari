[English](README.md) | 简体中文

# Vimfari

Vimfari 是适用于 macOS 上 Safari 的极简 Vimium 风格键盘导航扩展。

Vimfari 是独立实现，与 Vimium 项目无关，也没有基于 Vimium 的代码。

| 按键 | 功能 |
| --- | --- |
| `j` | 向下滚动 |
| `k` | 向上滚动 |
| `d` | 向下翻半页 |
| `u` | 向上翻半页 |
| `gg` | 滚动到顶部 |
| `G` | 滚动到底部 |
| `H` | 后退 |
| `L` | 前进 |
| `J` | 上一个标签页 |
| `K` | 下一个标签页 |
| `x` | 关闭标签页 |
| `X` | 恢复关闭的标签页 |
| `f` | 链接提示（当前标签页） |
| `F` | 链接提示（新后台标签页） |
| `gi` | 聚焦第一个输入框 |
| `/` | 在页面中查找 |
| `n` | 下一个匹配 |
| `N` | 上一个匹配 |
| `yy` | 复制页面网址 |
| `r` | 重新加载页面 |
| `Esc` | 取消 |

在文本输入框内按键会被忽略。

## 构建

```
xcodebuild -project "xcode/Vimfari/Vimfari.xcodeproj" -scheme Vimfari \
  -configuration Debug -derivedDataPath xcode/build -allowProvisioningUpdates \
  DEVELOPMENT_TEAM=<your team id> build
```

也可以运行 `DEVELOPMENT_TEAM=<your team id> scripts/install.sh`。该脚本依次完成 5 个步骤：

1. 构建项目。
2. 脚本把唯一的副本安装到 `~/Applications`。
3. 删除构建文件夹。
4. 向 Safari 重新注册扩展。
5. 打开一次应用。

安装完成后，打开 Safari →「设置」→「扩展」，勾选 Vimfari。

## 许可证

MIT，详见 [LICENSE](LICENSE)。
