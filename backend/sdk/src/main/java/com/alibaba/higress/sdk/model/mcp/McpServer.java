/*
 * Copyright (c) 2022-2024 Alibaba Group Holding Ltd.
 *
 * Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with
 * the License. You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on
 * an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the
 * specific language governing permissions and limitations under the License.
 */
package com.alibaba.higress.sdk.model.mcp;

import java.util.List;

import com.alibaba.higress.sdk.model.route.UpstreamService;

import com.fasterxml.jackson.annotation.JsonProperty;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.ToString;

/**
 * @author lvshui
 */
@Data
public class McpServer {
    @Deprecated
    private String id;
    @Schema(description = "Mcp server name")
    private String name;
    @Schema(description = "Mcp server description")
    private String description;
    @Schema(description = "Domains that the mcp server applies to.")
    private List<String> domains;
    @Schema(description = "Mcp server upstream services")
    private List<UpstreamService> services;
    @Schema(description = "Mcp server type", allowableValues = {"OPEN_API", "DATABASE", "DIRECT_ROUTE"})
    private McpServerTypeEnum type;

    @Schema(description = "Mcp server consumer auth info")
    private ConsumerAuthInfo consumerAuthInfo;

    /**
     * tools info for mcp server
     */
    @Schema(description = "Raw configurations in YAML format")
    private String rawConfigurations;

    /**
     * type = "DATABASE"
     */
    @Schema(description = "Database config. For DB type server, it is required")
    @ToString.Exclude
    private McpServerDBConfig dbConfig;

    @Schema(description = "Database type", allowableValues = {"MYSQL", "POSTGRESQL", "SQLITE", "CLICKHOUSE"})
    private McpServerDBTypeEnum dbType;

    @Schema(description = "HTTP Basic username for the database MCP endpoint, independent of the database login")
    private String mcpUsername;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    @ToString.Exclude
    @Schema(description = "MCP endpoint password. Omit to retain the password for an unchanged username.")
    private String mcpPassword;

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private Boolean mcpPasswordConfigured;

    /**
     * type= "DIRECT_ROUTE"
     */
    @Schema(description = "Direct route config.")
    private McpServerDirectRouteConfig directRouteConfig;
}
