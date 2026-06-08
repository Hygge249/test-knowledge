---
id: KB-20260606-001
title: 审批流匹配时 empDeptList.get(0) 在多部门记录下取到错误部门
domain: 审批流
type: 坑点
severity: P0
tags: [审批流, 组织架构, 代订, empDeptList, getModel, applyDepartmentId]
source:
  requirement: ""
  date: 2026-06-06
  author: AI
  ai_model: claude-opus-4-8
related:
  - KB-20260606-002
  - KB-20260606-004
  - file://D:/Tumei/travel-manage-service/src/main/java/com/yyztmc/travelmanageservice/service/impl/ApplyInfoServiceImpl.java:558
---
# KB-20260606-001 审批流匹配时 empDeptList.get(0) 在多部门记录下取到错误部门
**域：审批流 | **类型：**坑点 | **严重度：**P0

**场景**

员工（如李燕）在 `user_department_relation` 表中存在两条记录，分属不同分公司（不同 `base_department_id`）。当有人替该员工创建申请单（AGENT 模式），且从集团（COMPANY）登录时，系统会查出该员工的全部部门记录。

如果前端未明确传递 `applyDepartmentId`（或传 null/0），代码会取 `empDeptList.get(0)` —— SQL 查询结果的第一条记录。由于查询没有 ORDER BY，第一条记录是不确定的。

**根因**

`ApplyInfoServiceImpl.java:556-558`：

```java
if (applyDepartmentId == null || applyDepartmentId == 0 || !deptIds.contains(request.getApplyDepartmentId())) {
    UserDepartmentRelationEntity userDepartmentRelationEntity = empDeptList.get(0);
    applyDepartmentId = userDepartmentRelationEntity.getDepartmentId();
}
```

`empDeptList` 来自无排序的 SQL 查询，`get(0)` 取值不确定。如果第一条记录的 `department_id` 不是审批流模板 `deptInfo` 中配置的部门，模板匹配失败。

**影响**

审批流匹配可能走到错误的兜底默认模板，绕过业务预期的审批流程。

**解决/规避**

1. **短期**：确保前端传递正确的 `applyDepartmentId`
2. **长期**：当 `empDeptList` 有多条记录时，应优先匹配与当前登录分公司一致的记录，而非盲目取第一条

**复用建议**

凡涉及员工所属部门解析的测试（审批流、差标、权限），都需考虑：
- 员工在多个分公司/部门有记录的边界场景
- 集团登录 vs 分公司登录对部门过滤的影响
- 前端是否传递了 `applyDepartmentId`
