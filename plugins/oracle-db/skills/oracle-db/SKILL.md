---
name: oracle-db
description: Oracle Database reference index of 148 guides covering SQL, PL/SQL, performance tuning, security, ORDS, SQLcl, migrations, administration and containers. Use when writing, reviewing or tuning Oracle SQL or PL/SQL, or working with Oracle administration, ORDS, SQLcl or migrations.
---

# Oracle Database Guides

Reference guides for Oracle Database. Find the row that matches the task, then read only that guide (and a neighbour if needed). Do not load all guides at once.

Guides are derived from [krisrice/oracle-db-skills](https://github.com/krisrice/oracle-db-skills) (MIT, see `LICENSE-oracle-db-skills` in the plugin root).

For live database access, use the `sqlcl` MCP server bundled with this plugin; see `guides/sqlcl/sqlcl-mcp-server.md`. For ORA- error investigation, use the `oracle-exception` skill.

| Category | Guide | Topic |
|---|---|---|
| admin | [backup-recovery.md](guides/admin/backup-recovery.md) | Oracle RMAN Backup and Recovery |
| admin | [dataguard.md](guides/admin/dataguard.md) | Oracle Data Guard |
| admin | [redo-log-management.md](guides/admin/redo-log-management.md) | Oracle Redo Log Management |
| admin | [rman-basics.md](guides/admin/rman-basics.md) | RMAN Basics: Commands, Configuration, and Operations |
| admin | [undo-management.md](guides/admin/undo-management.md) | Oracle Undo Management |
| admin | [user-management.md](guides/admin/user-management.md) | Oracle User Management |
| agent | [client-identification.md](guides/agent/client-identification.md) | Client Identification and Agent Traceability in Oracle |
| agent | [destructive-op-guards.md](guides/agent/destructive-op-guards.md) | Destructive Operation Guards for Agents |
| agent | [idempotency-patterns.md](guides/agent/idempotency-patterns.md) | Idempotency Patterns for Agent-Generated SQL |
| agent | [intent-disambiguation.md](guides/agent/intent-disambiguation.md) | Intent Disambiguation for Agent SQL Generation |
| agent | [nl-to-sql-patterns.md](guides/agent/nl-to-sql-patterns.md) | Natural Language to SQL Mapping Patterns |
| agent | [ora-error-catalog.md](guides/agent/ora-error-catalog.md) | ORA- Error Catalog for Agent Self-Correction |
| agent | [safe-dml-patterns.md](guides/agent/safe-dml-patterns.md) | Safe DML Patterns for Agents |
| agent | [schema-discovery.md](guides/agent/schema-discovery.md) | Schema Discovery Queries for Agents |
| appdev | [connection-pooling.md](guides/appdev/connection-pooling.md) | Connection Pooling in Oracle Database |
| appdev | [dotnet-oracle.md](guides/appdev/dotnet-oracle.md) | .NET + Oracle Database (ODP.NET) |
| appdev | [golang-oracle.md](guides/appdev/golang-oracle.md) | Go + Oracle Database |
| appdev | [java-oracle-jdbc.md](guides/appdev/java-oracle-jdbc.md) | Java + Oracle Database (JDBC) |
| appdev | [json-in-oracle.md](guides/appdev/json-in-oracle.md) | JSON in Oracle Database |
| appdev | [locking-concurrency.md](guides/appdev/locking-concurrency.md) | Locking and Concurrency in Oracle Database |
| appdev | [nodejs-oracledb.md](guides/appdev/nodejs-oracledb.md) | Node.js + Oracle Database |
| appdev | [oracle-text.md](guides/appdev/oracle-text.md) | Oracle Text: Full-Text Search |
| appdev | [python-oracledb.md](guides/appdev/python-oracledb.md) | Python + Oracle Database |
| appdev | [sequences-identity.md](guides/appdev/sequences-identity.md) | Sequences and Identity Columns in Oracle Database |
| appdev | [spatial-data.md](guides/appdev/spatial-data.md) | Spatial Data in Oracle Database |
| appdev | [sql-property-graph.md](guides/appdev/sql-property-graph.md) | SQL Property Graphs in Oracle Database |
| appdev | [transaction-management.md](guides/appdev/transaction-management.md) | Transaction Management in Oracle Database |
| appdev | [xml-in-oracle.md](guides/appdev/xml-in-oracle.md) | XML in Oracle Database |
| architecture | [dataguard.md](guides/architecture/dataguard.md) | Oracle Data Guard |
| architecture | [exadata-features.md](guides/architecture/exadata-features.md) | Oracle Exadata Features: Smart Scan, HCC, and Storage Offload |
| architecture | [inmemory-column-store.md](guides/architecture/inmemory-column-store.md) | Oracle In-Memory Column Store |
| architecture | [multitenant.md](guides/architecture/multitenant.md) | Oracle Multitenant Architecture: CDB and PDB Management |
| architecture | [oracle-cloud-oci.md](guides/architecture/oracle-cloud-oci.md) | Oracle Database on OCI: Cloud Services Reference |
| architecture | [rac-concepts.md](guides/architecture/rac-concepts.md) | Oracle Real Application Clusters (RAC) Architecture |
| containers | [adb-free.md](guides/containers/adb-free.md) | `adb-free` OCR Repository |
| containers | [cman.md](guides/containers/cman.md) | `cman` OCR Repository |
| containers | [container-selection-matrix.md](guides/containers/container-selection-matrix.md) | Oracle OCR Database Containers: Selection Matrix |
| containers | [enterprise.md](guides/containers/enterprise.md) | `enterprise` OCR Repository |
| containers | [enterprise_ru.md](guides/containers/enterprise_ru.md) | `enterprise_ru` OCR Repository |
| containers | [free.md](guides/containers/free.md) | `free` OCR Repository |
| containers | [graph-quickstart.md](guides/containers/graph-quickstart.md) | `graph-quickstart` OCR Repository |
| containers | [gsm.md](guides/containers/gsm.md) | `gsm` OCR Repository |
| containers | [gsm_ru.md](guides/containers/gsm_ru.md) | `gsm_ru` OCR Repository |
| containers | [instantclient.md](guides/containers/instantclient.md) | `instantclient` OCR Repository |
| containers | [microtx-ee-console.md](guides/containers/microtx-ee-console.md) | `microtx-ee-console` OCR Repository |
| containers | [microtx-ee-coordinator.md](guides/containers/microtx-ee-coordinator.md) | `microtx-ee-coordinator` OCR Repository |
| containers | [observability-exporter.md](guides/containers/observability-exporter.md) | `observability-exporter` OCR Repository |
| containers | [operator.md](guides/containers/operator.md) | `operator` OCR Repository |
| containers | [ords.md](guides/containers/ords.md) | `ords` OCR Repository |
| containers | [otmm.md](guides/containers/otmm.md) | `otmm` OCR Repository |
| containers | [private-ai.md](guides/containers/private-ai.md) | `private-ai` OCR Repository |
| containers | [rac.md](guides/containers/rac.md) | `rac` OCR Repository |
| containers | [rac_ru.md](guides/containers/rac_ru.md) | `rac_ru` OCR Repository |
| containers | [sqlcl.md](guides/containers/sqlcl.md) | `sqlcl` OCR Repository |
| design | [data-modeling.md](guides/design/data-modeling.md) | Data Modeling for Oracle Database |
| design | [erd-design.md](guides/design/erd-design.md) | ERD Design & Normalization for Oracle Database |
| design | [partitioning-strategy.md](guides/design/partitioning-strategy.md) | Oracle Partitioning Strategy |
| design | [tablespace-design.md](guides/design/tablespace-design.md) | Oracle Tablespace Design |
| devops | [database-testing.md](guides/devops/database-testing.md) | Database Testing with utPLSQL |
| devops | [edition-based-redefinition.md](guides/devops/edition-based-redefinition.md) | Edition-Based Redefinition (EBR) in Oracle DB |
| devops | [online-operations.md](guides/devops/online-operations.md) | Online Operations in Oracle DB |
| devops | [schema-migrations.md](guides/devops/schema-migrations.md) | Schema Migrations for Oracle DB |
| devops | [version-control-sql.md](guides/devops/version-control-sql.md) | Version Control for Oracle SQL and Schema Objects |
| features | [advanced-queuing.md](guides/features/advanced-queuing.md) | Oracle Advanced Queuing (AQ) and Transactional Event Queues (TQ) |
| features | [ai-profiles.md](guides/features/ai-profiles.md) | AI Profiles and Provider Configuration in Oracle 26ai |
| features | [database-links.md](guides/features/database-links.md) | Oracle Database Links |
| features | [dbms-scheduler.md](guides/features/dbms-scheduler.md) | Oracle DBMS_SCHEDULER |
| features | [dbms-vector.md](guides/features/dbms-vector.md) | DBMS_VECTOR and DBMS_VECTOR_CHAIN in Oracle 26ai |
| features | [materialized-views.md](guides/features/materialized-views.md) | Oracle Materialized Views |
| features | [oracle-apex.md](guides/features/oracle-apex.md) | Oracle APEX (Application Express) |
| features | [select-ai.md](guides/features/select-ai.md) | Select AI in Oracle 26ai and 19c |
| features | [vector-search.md](guides/features/vector-search.md) | AI Vector Search in Oracle |
| features | [virtual-columns.md](guides/features/virtual-columns.md) | Oracle Virtual Columns |
| frameworks | [dapper-oracle.md](guides/frameworks/dapper-oracle.md) | Dapper + Oracle Database |
| frameworks | [django-oracle.md](guides/frameworks/django-oracle.md) | Django + Oracle Database |
| frameworks | [gorm-oracle.md](guides/frameworks/gorm-oracle.md) | GORM + Oracle Database |
| frameworks | [mybatis-oracle.md](guides/frameworks/mybatis-oracle.md) | MyBatis + Oracle Database |
| frameworks | [pandas-oracle.md](guides/frameworks/pandas-oracle.md) | Pandas + Oracle Database |
| frameworks | [sequelize-oracle.md](guides/frameworks/sequelize-oracle.md) | Sequelize + Oracle Database |
| frameworks | [spring-data-jpa-oracle.md](guides/frameworks/spring-data-jpa-oracle.md) | Spring Data JPA + Oracle Database |
| frameworks | [sqlalchemy-oracle.md](guides/frameworks/sqlalchemy-oracle.md) | SQLAlchemy + Oracle Database |
| frameworks | [typeorm-oracle.md](guides/frameworks/typeorm-oracle.md) | TypeORM + Oracle Database |
| migrations | [migrate-db2-to-oracle.md](guides/migrations/migrate-db2-to-oracle.md) | Migrating IBM DB2 to Oracle |
| migrations | [migrate-mongodb-to-oracle.md](guides/migrations/migrate-mongodb-to-oracle.md) | Migrating MongoDB to Oracle |
| migrations | [migrate-mysql-to-oracle.md](guides/migrations/migrate-mysql-to-oracle.md) | Migrating MySQL to Oracle |
| migrations | [migrate-postgres-to-oracle.md](guides/migrations/migrate-postgres-to-oracle.md) | Migrating PostgreSQL to Oracle |
| migrations | [migrate-redshift-to-oracle.md](guides/migrations/migrate-redshift-to-oracle.md) | Migrating Amazon Redshift to Oracle |
| migrations | [migrate-snowflake-to-oracle.md](guides/migrations/migrate-snowflake-to-oracle.md) | Migrating Snowflake to Oracle |
| migrations | [migrate-sqlite-to-oracle.md](guides/migrations/migrate-sqlite-to-oracle.md) | Migrating SQLite to Oracle |
| migrations | [migrate-sqlserver-to-oracle.md](guides/migrations/migrate-sqlserver-to-oracle.md) | Migrating SQL Server to Oracle |
| migrations | [migrate-sybase-to-oracle.md](guides/migrations/migrate-sybase-to-oracle.md) | Migrating Sybase ASE to Oracle |
| migrations | [migrate-teradata-to-oracle.md](guides/migrations/migrate-teradata-to-oracle.md) | Migrating Teradata to Oracle |
| migrations | [migration-assessment.md](guides/migrations/migration-assessment.md) | Migration Assessment Guide |
| migrations | [migration-cutover-strategy.md](guides/migrations/migration-cutover-strategy.md) | Migration Cutover Strategy |
| migrations | [migration-data-validation.md](guides/migrations/migration-data-validation.md) | Migration Data Validation |
| migrations | [oracle-migration-tools.md](guides/migrations/oracle-migration-tools.md) | Oracle Migration Tools Reference |
| monitoring | [adrci-usage.md](guides/monitoring/adrci-usage.md) | ADRCI Usage |
| monitoring | [alert-log-analysis.md](guides/monitoring/alert-log-analysis.md) | Alert Log Analysis |
| monitoring | [health-monitor.md](guides/monitoring/health-monitor.md) | Health Monitor and Database Advisors |
| monitoring | [space-management.md](guides/monitoring/space-management.md) | Space Management |
| monitoring | [top-sql-queries.md](guides/monitoring/top-sql-queries.md) | Top SQL Queries and SQL Monitoring |
| ords | [ords-architecture.md](guides/ords/ords-architecture.md) | ORDS Architecture: Components, Request Flow, and Deployment Models |
| ords | [ords-authentication.md](guides/ords/ords-authentication.md) | ORDS Authentication and Authorization |
| ords | [ords-auto-rest.md](guides/ords/ords-auto-rest.md) | ORDS AutoREST: Automatic REST Enablement for Tables, Views, and Procedures |
| ords | [ords-file-upload-download.md](guides/ords/ords-file-upload-download.md) | ORDS File Upload and Download: BLOB Handling via REST |
| ords | [ords-installation.md](guides/ords/ords-installation.md) | ORDS Installation and Configuration |
| ords | [ords-metadata-catalog.md](guides/ords/ords-metadata-catalog.md) | ORDS Metadata Catalog and OpenAPI Documentation |
| ords | [ords-monitoring.md](guides/ords/ords-monitoring.md) | ORDS Monitoring, Performance Tuning, and Troubleshooting |
| ords | [ords-pl-sql-gateway.md](guides/ords/ords-pl-sql-gateway.md) | ORDS PL/SQL Gateway: Calling Stored Procedures and Returning Custom Results |
| ords | [ords-rest-api-design.md](guides/ords/ords-rest-api-design.md) | ORDS REST API Design: Modules, Templates, Handlers, and Full API Construction |
| ords | [ords-security.md](guides/ords/ords-security.md) | ORDS Security: Hardening, CORS, Rate Limiting, and Defense-in-Depth |
| performance | [ash-analysis.md](guides/performance/ash-analysis.md) | ASH Analysis — Active Session History |
| performance | [awr-reports.md](guides/performance/awr-reports.md) | AWR Reports — Automatic Workload Repository |
| performance | [explain-plan.md](guides/performance/explain-plan.md) | Explain Plan — Execution Plan Analysis |
| performance | [index-strategy.md](guides/performance/index-strategy.md) | Index Strategy — Oracle Index Types and Usage |
| performance | [memory-tuning.md](guides/performance/memory-tuning.md) | Memory Tuning — SGA, PGA, and Oracle Memory Management |
| performance | [optimizer-stats.md](guides/performance/optimizer-stats.md) | Optimizer Statistics — Collection, Management, and Tuning |
| performance | [wait-events.md](guides/performance/wait-events.md) | Wait Events — Diagnosis and Remediation |
| plsql | [plsql-code-quality.md](guides/plsql/plsql-code-quality.md) | PL/SQL Code Quality |
| plsql | [plsql-collections.md](guides/plsql/plsql-collections.md) | PL/SQL Collections |
| plsql | [plsql-compiler-options.md](guides/plsql/plsql-compiler-options.md) | PL/SQL Compiler Options |
| plsql | [plsql-cursors.md](guides/plsql/plsql-cursors.md) | PL/SQL Cursors |
| plsql | [plsql-debugging.md](guides/plsql/plsql-debugging.md) | PL/SQL Debugging |
| plsql | [plsql-error-handling.md](guides/plsql/plsql-error-handling.md) | PL/SQL Error Handling |
| plsql | [plsql-package-design.md](guides/plsql/plsql-package-design.md) | PL/SQL Package Design |
| plsql | [plsql-patterns.md](guides/plsql/plsql-patterns.md) | PL/SQL Design Patterns |
| plsql | [plsql-performance.md](guides/plsql/plsql-performance.md) | PL/SQL Performance |
| plsql | [plsql-security.md](guides/plsql/plsql-security.md) | PL/SQL Security |
| security | [auditing.md](guides/security/auditing.md) | Oracle Database Auditing |
| security | [data-masking.md](guides/security/data-masking.md) | Oracle Data Masking and Redaction |
| security | [encryption.md](guides/security/encryption.md) | Oracle Database Encryption |
| security | [network-security.md](guides/security/network-security.md) | Oracle Network Security |
| security | [privilege-management.md](guides/security/privilege-management.md) | Oracle Privilege Management |
| security | [row-level-security.md](guides/security/row-level-security.md) | Oracle Row-Level Security (Virtual Private Database) |
| sql-dev | [dynamic-sql.md](guides/sql-dev/dynamic-sql.md) | Dynamic SQL in Oracle |
| sql-dev | [pl-sql-best-practices.md](guides/sql-dev/pl-sql-best-practices.md) | PL/SQL Best Practices |
| sql-dev | [sql-best-practices.md](guides/sql-dev/sql-best-practices.md) | SQL Best Practices in Oracle |
| sql-dev | [sql-injection-avoidance.md](guides/sql-dev/sql-injection-avoidance.md) | SQL Injection Avoidance in Oracle |
| sql-dev | [sql-patterns.md](guides/sql-dev/sql-patterns.md) | SQL Patterns in Oracle |
| sql-dev | [sql-tuning.md](guides/sql-dev/sql-tuning.md) | SQL Tuning in Oracle |
| sqlcl | [sqlcl-basics.md](guides/sqlcl/sqlcl-basics.md) | SQLcl Basics |
| sqlcl | [sqlcl-cicd.md](guides/sqlcl/sqlcl-cicd.md) | SQLcl in CI/CD Pipelines |
| sqlcl | [sqlcl-data-loading.md](guides/sqlcl/sqlcl-data-loading.md) | SQLcl Data Loading |
| sqlcl | [sqlcl-ddl-generation.md](guides/sqlcl/sqlcl-ddl-generation.md) | SQLcl DDL Generation |
| sqlcl | [sqlcl-formatting.md](guides/sqlcl/sqlcl-formatting.md) | SQLcl Output Formatting |
| sqlcl | [sqlcl-liquibase.md](guides/sqlcl/sqlcl-liquibase.md) | SQLcl Built-in Liquibase |
| sqlcl | [sqlcl-mcp-server.md](guides/sqlcl/sqlcl-mcp-server.md) | SQLcl MCP Server |
| sqlcl | [sqlcl-scripting.md](guides/sqlcl/sqlcl-scripting.md) | SQLcl Scripting with JavaScript |
