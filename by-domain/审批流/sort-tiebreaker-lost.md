---
id: KB-20260606-003
title: 多模板同时命中时 sort 相同导致 tiebreaker 不确定
domain: 审批流
type: 坑点
severity: P1
tags: [审批流, sort, tiebreaker, 模板优先级, modifyTime]
source:
  requirement: ""
  date: 2026-06-06
  author: AI
  ai_model: claude-opus-4-8
related:
  - KB-20260606-001
  - file://D:/Tumei/travel-manage-service/src/main/java/com/yyztmc/travelmanageservice/service/impl/ApplyInfoServiceImpl.java:7437
---
# KB-20260606-003 多模板同时命中时 sort 相同导致 tiebreaker 不确定
**域：审批流 | **类型：**坑点 | **严重度：**P1

**场景**

两个审批流模板同时匹配某个申请单（一个通过 deptInfo 部门匹配，一个通过 applyDepartTypeList 部门主管匹配），两者的 `sort` 值都是 0，`modifyTime` 也完全相同。tiebreaker 最终取到了列表中排在前面的模板（非预期的新模板）。

**根因**

`ApplyInfoServiceImpl.java:7437-7446`：

```java
// 1. 取 sort 最大的
CompanyApplyTemplateEntity companyApplyTemplate = collect.stream()
    .max(Comparator.comparing(CompanyApplyTemplateEntity::getSort)).get();
// 2. sort 相同的，取 modifyTime 最新的
List<CompanyApplyTemplateEntity> collect2 = collect.stream()
    .filter(item -> item.getSort().equals(companyApplyTemplate.getSort())).collect(Collectors.toList());
// 3. modifyTime 也相同的，取列表中排在前面的（依赖 SQL 返回顺序）
List<CompanyApplyTemplateEntity> collect1 = collect2.stream()
    .sorted(Comparator.comparing(BaseEntity::getModifyTime).reversed()).collect(Collectors.toList());
return collect1.get(0);
```

sort 值越大优先级越高。当 sort 和 modifyTime 都相同，结果依赖 SQL 返回顺序，不可控。

**影响**

预期的新审批流可能被旧的模板"抢走"，且难以排查（因为日志显示两个都匹配了）。

**解决/规避**

1. 新建审批流模板时，将 `sort` 设为比现有模板更大的值（如 1、10）
2. 定期检查 sort 值相同的模板，确保优先级符合预期

**复用建议**

- 配置审批流模板后，验证：同一个人提交申请单时，是否命中了预期的模板
- 尤其注意"部门主管"类通用模板（`applyDepartTypeList = [DIRECTOR]`）与新部门专属模板的优先级关系
