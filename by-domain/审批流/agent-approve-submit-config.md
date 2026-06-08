---
id: KB-20260606-004
title: 替（AGENT）模式下审批流匹配的员工ID由 applyApproveSubmit 配置决定
domain: 审批流
type: 分析思路
severity: P1
tags: [审批流, 代订, setSubmitUserApply, FIRST_USER, applyApproveSubmit, AGENT]
source:
  requirement: ""
  date: 2026-06-06
  author: AI
  ai_model: claude-opus-4-8
related:
  - KB-20260606-001
  - file://D:/Tumei/travel-manage-service/src/main/java/com/yyztmc/travelmanageservice/service/impl/ApplyInfoServiceImpl.java:8962
---
# KB-20260606-004 替（AGENT）模式下审批流匹配的员工ID由 applyApproveSubmit 配置决定
**域：审批流 | **类型：**分析思路 | **严重度：**P1

**场景**

员工 A（冷韵茹）替员工 B（李燕）创建申请单。审批流需要匹配员工 B 所在的部门。

但审批流匹配使用的员工ID，不是直接取出行人，而是由 `setSubmitUserApply()` 根据公司配置 `applyApproveSubmit` 决定。

**核心链路**

`ApplyInfoServiceImpl.java` 中的关键路径：

1. **第 411-455 行**：非 TRAVEL 模式 → `employeeId = userInfoDto.getEmployeeId()`（登录人 = 冷韵茹）
2. **第 458 行**：`empIds = setSubmitUserApply(applyApproveConfig, applyMode, employees, loginEmployeeId)`
3. **第 8965-8966 行**：AGENT 模式下传参 `ApplyModeEnum.SELF` 去匹配配置
4. **第 8982-8994 行**：根据 `ApplyApproveSubmitEnum` 返回不同员工列表

| applyApproveSubmit | 返回的员工ID | 匹配的部门 |
|-------------------|-------------|-----------|
| `SUBMIT_USER`（默认） | 冷韵茹（登录人） | 冷韵茹的部门 |
| `FIRST_USER` | 李燕（第一个出行人） | 李燕的部门 |
| `ALL_USER` | 所有出行人 | 多人的部门 |

**影响**

如果配置为默认的 `SUBMIT_USER`，代订模式下用代订人的部门去匹配审批流，必然匹配不到出行人所在部门的审批流。

**分析要点**

测试代订模式审批流时，必须确认：
1. `company_apply_config.apply_approve_config` 中的 `applyMode` 和 `applyApproveSubmit`
2. 配置为 `FIRST_USER` 或 `ALL_USER` 才能用出行人的部门匹配
3. AGENT 模式在代码中实际查找的是 `applyMode = SELF` 的配置（第 8966 行有意为之）
