---
id: KB-20260606-002
title: getModel() 模板分公司隔离查询导致绑定分公司的模板被过滤
domain: 审批流
type: 坑点
severity: P0
tags: [审批流, 分公司, departmentId, getModel, loginTokenType, affiliateId]
source:
  requirement: ""
  date: 2026-06-06
  author: AI
  ai_model: claude-opus-4-8
related:
  - KB-20260606-001
  - file://D:/Tumei/travel-manage-service/src/main/java/com/yyztmc/travelmanageservice/service/impl/ApplyInfoServiceImpl.java:7329
---
# KB-20260606-002 getModel() 模板分公司隔离查询导致绑定分公司的模板被过滤
**域：审批流 | **类型：**坑点 | **严重度：**P0

**场景**

在 PT 配置了一个审批流模板，绑定到某分公司（`company_apply_template.department_id = 5543`）。该模板的适用范围是某具体部门（`dept_info = [{deptId: 38158}]`）。

当用户以集团（COMPANY）身份登录时，`getModel()` 的模板查询条件为：

```sql
WHERE (department_id = <affiliateId> OR department_id IS NULL)
```

如果用户的 `affiliateId` 不等于 5543 且不为 null，则模板被 SQL 层直接过滤，不会进入后续的员工/部门匹配。

**根因**

`ApplyInfoServiceImpl.java:7329-7335`：

```java
if (LoginTokenTypeEnum.DEPARTMENT.equals(userInfoDto.getLoginTokenType()) 
    && config != null && config.getDepartmentId() != null) {
    queryWrapper.eq(CompanyApplyTemplateEntity::getDepartmentId, config.getDepartmentId());
} else {
    queryWrapper.and(wrapper -> {
        wrapper.eq(CompanyApplyTemplateEntity::getDepartmentId, userInfoDto.getAffiliateId())
            .or().isNull(CompanyApplyTemplateEntity::getDepartmentId);
    });
}
```

集团登录时只能看到 `department_id = affiliateId` 或 `department_id IS NULL` 的模板。绑定到其他分公司的模板被排除。

**影响**

即使员工和部门都匹配，模板也可能在 SQL 层就被过滤掉，导致匹配失败走到默认模板。

**解决/规避**

1. 用户需要用分公司身份登录（选择对应的分公司），而非集团身份
2. 或者将模板的 `department_id` 设为 NULL（不绑定分公司）

**复用建议**

测试审批流时，需要验证：
- 不同登录身份（集团 vs 各分公司）下，模板的可见性
- 模板 `department_id` 为 NULL 和具体值的不同行为
