<?php
class Portfolio {
    private PDO $conn;
    private array $collections = [
        'competencies' => ['table' => 'competencies', 'fields' => ['title', 'description']],
        'education' => ['table' => 'education', 'fields' => ['date_range', 'institution', 'course', 'location', 'graduation']],
        'coursework' => ['table' => 'coursework', 'fields' => ['title', 'description', 'certificate', 'date_label', 'image_url']],
        'projects' => ['table' => 'projects', 'fields' => ['title', 'description', 'technologies', 'achievement', 'link', 'date_label', 'image_url', 'demo_url', 'source_url']],
        'leadership' => ['table' => 'leadership', 'fields' => ['title', 'role', 'description', 'achievement', 'date_label']],
        'links' => ['table' => 'portfolio_links', 'fields' => ['label', 'url']],
        'references' => ['table' => 'portfolio_references', 'fields' => ['name', 'position', 'email', 'phone']],
        'skill_groups' => ['table' => 'skill_groups', 'fields' => ['group_name']],
        'skill_items' => ['table' => 'skill_items', 'fields' => ['group_id', 'name', 'level']],
        'custom_sections' => ['table' => 'portfolio_sections', 'fields' => ['title', 'intro']],
        'custom_section_items' => ['table' => 'portfolio_section_items', 'fields' => ['section_id', 'title', 'description', 'image_url', 'link_url', 'link_label']]
    ];

    public function __construct(PDO $db) { $this->conn = $db; }

    public function getContent(): array {
        return [
            'profile' => $this->getSingleton('profile'),
            'footer' => $this->getSingleton('footer'),
            'competencies' => $this->getRows('competencies'),
            'education' => $this->getRows('education'),
            'coursework' => $this->getRows('coursework'),
            'projects' => $this->getRows('projects'),
            'skills' => $this->getSkills(),
            'leadership' => $this->getRows('leadership'),
            'links' => $this->getRows('links'),
            'references' => $this->getRows('references'),
            'skill_groups' => $this->getRows('skill_groups'),
            'skill_items' => $this->getRows('skill_items'),
            'custom_sections' => $this->getCustomSections()
        ];
    }

    public function getUpdatedAt(): ?string {
        return $this->conn->query('SELECT updated_at FROM content_updates WHERE id = 1')->fetchColumn() ?: null;
    }

    public function saveSingleton(string $section, array $data): bool {
        $fields = $section === 'profile'
            ? ['eyebrow', 'name', 'subtitle', 'birthdate', 'phone', 'email', 'objective', 'image_url']
            : ['copyright', 'email', 'phone', 'linkedin', 'github'];
        $values = $this->onlyFields($data, $fields);
        $sets = implode(', ', array_map(fn($field) => "$field = :$field", $fields));
        $stmt = $this->conn->prepare("UPDATE {$section} SET $sets WHERE id = 1");
        $saved = $stmt->execute($values);
        $this->touch();
        return $saved;
    }

    public function createRow(string $section, array $data): int {
        $definition = $this->definition($section);
        $values = $this->onlyFields($data, $definition['fields']);
        if (in_array($section, ['custom_sections', 'custom_section_items'], true)) {
            $this->validateCustomContent($section, $values);
        }
        $columns = implode(', ', array_keys($values));
        $placeholders = implode(', ', array_map(fn($field) => ":$field", array_keys($values)));
        $stmt = $this->conn->prepare("INSERT INTO {$definition['table']} ($columns) VALUES ($placeholders) RETURNING id");
        $stmt->execute($values);
        $newId = (int)$stmt->fetchColumn();
        $this->touch();
        return $newId;
    }

    public function updateRow(string $section, int $id, array $data): bool {
        $definition = $this->definition($section);
        $fields = $section === 'custom_section_items'
            ? ['title', 'description', 'image_url', 'link_url', 'link_label']
            : $definition['fields'];
        $values = $this->onlyFields($data, $fields);
        if (in_array($section, ['custom_sections', 'custom_section_items'], true)) {
            $this->validateCustomContent($section, $values);
        }
        $sets = implode(', ', array_map(fn($field) => "$field = :$field", $fields));
        $values['id'] = $id;
        $stmt = $this->conn->prepare("UPDATE {$definition['table']} SET $sets WHERE id = :id");
        $saved = $stmt->execute($values);
        $this->touch();
        return $saved;
    }

    public function deleteRow(string $section, int $id): bool {
        $definition = $this->definition($section);
        $stmt = $this->conn->prepare("DELETE FROM {$definition['table']} WHERE id = :id");
        $deleted = $stmt->execute(['id' => $id]);
        $this->touch();
        return $deleted;
    }

    private function getSingleton(string $table): array {
        $stmt = $this->conn->query("SELECT * FROM {$table} WHERE id = 1 LIMIT 1");
        $row = $stmt->fetch() ?: [];
        unset($row['updated_at']);
        return $row;
    }

    private function getRows(string $section): array {
        $definition = $this->definition($section);
        $rows = $this->conn->query("SELECT * FROM {$definition['table']} ORDER BY sort_order ASC, id ASC")->fetchAll();
        foreach ($rows as &$row) unset($row['sort_order'], $row['created_at'], $row['updated_at']);
        return $rows;
    }

    private function getSkills(): array {
        $groups = $this->conn->query('SELECT * FROM skill_groups ORDER BY sort_order ASC, id ASC')->fetchAll();
        $items = $this->conn->query('SELECT * FROM skill_items ORDER BY sort_order ASC, id ASC')->fetchAll();
        $result = [];
        foreach ($groups as $group) {
            $groupItems = array_filter($items, fn($item) => (int)$item['group_id'] === (int)$group['id']);
            $result[] = ['id' => (int)$group['id'], 'group' => $group['group_name'], 'items' => array_values(array_map(
                fn($item) => ['id' => (int)$item['id'], 'name' => $item['name'], 'level' => $item['level']], $groupItems
            ))];
        }
        return $result;
    }

    private function getCustomSections(): array {
        $sections = $this->getRows('custom_sections');
        $items = $this->getRows('custom_section_items');
        foreach ($sections as &$section) {
            $section['id'] = (int)$section['id'];
            $section['items'] = array_values(array_map(
                static fn($item) => [
                    'id' => (int)$item['id'],
                    'title' => $item['title'],
                    'description' => $item['description'],
                    'image_url' => $item['image_url'],
                    'link_url' => $item['link_url'],
                    'link_label' => $item['link_label']
                ],
                array_filter($items, static fn($item) => (int)$item['section_id'] === (int)$section['id'])
            ));
        }
        unset($section);
        return $sections;
    }

    private function validateCustomContent(string $section, array $values): void {
        if (trim((string)($values['title'] ?? '')) === '') {
            throw new InvalidArgumentException('A title is required.');
        }
        $titleLength = preg_match_all('/./us', (string)$values['title'], $characters);
        if ($titleLength === false) throw new InvalidArgumentException('Titles must be valid UTF-8 text.');
        if ($titleLength > 180) {
            throw new InvalidArgumentException('Titles must be 180 characters or fewer.');
        }
        if ($section === 'custom_section_items' && array_key_exists('section_id', $values)) {
            $sectionId = (int)($values['section_id'] ?? 0);
            if ($sectionId < 1) throw new InvalidArgumentException('A valid custom section is required.');
            $stmt = $this->conn->prepare('SELECT id FROM portfolio_sections WHERE id = :id');
            $stmt->execute(['id' => $sectionId]);
            if (!$stmt->fetchColumn()) throw new InvalidArgumentException('The selected custom section no longer exists.');
        }
    }

    private function definition(string $section): array {
        if (!isset($this->collections[$section])) throw new InvalidArgumentException('Unknown portfolio section.');
        return $this->collections[$section];
    }

    private function onlyFields(array $data, array $fields): array {
        $values = [];
        foreach ($fields as $field) {
            if ($field === 'group_id' || $field === 'section_id') {
                $values[$field] = (int)($data[$field] ?? 0);
            } else {
                $values[$field] = trim((string)($data[$field] ?? ''));
            }
        }
        return $values;
    }

    private function touch(): void {
        $this->conn->exec(
            'INSERT INTO content_updates (id, updated_at) VALUES (1, CURRENT_TIMESTAMP) '
            . 'ON CONFLICT (id) DO UPDATE SET updated_at = CURRENT_TIMESTAMP'
        );
    }
}